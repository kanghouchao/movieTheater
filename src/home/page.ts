import { countries, films, filmsByCountry } from '../data.ts';
import { esc, filmLinks, filmPath, tagList } from '../format.ts';
import type { Film } from '../types.ts';

/** 有预告片的电影才上首页：背景用预告片缩略图，按钮直接去看预告 */
const picks = films.filter(film => film.trailer);
const MORE = 5;

/** 从 picks 里随机取 count 部，排除 except */
function sample(count: number, except: Film) {
  return picks.filter(film => film !== except).toSorted(() => Math.random() - 0.5).slice(0, count);
}

/**
 * 首页：整屏推荐一部电影，每次打开随机一部，可以再换一部；底部是另外几部推荐。
 */
export function showHomePage(root: HTMLElement) {
  let current = picks[Math.floor(Math.random() * picks.length)];
  root.innerHTML = layout(current);
  root.onclick = event => {
    if (!(event.target as Element).closest('.shuffle')) return;
    current = sample(1, current)[0];
    root.innerHTML = layout(current);
    window.scrollTo(0, 0);
  };
  window.scrollTo(0, 0);
}

function layout(film: Film) {
  const country = countries[film.country];
  const sameCountry = filmsByCountry.get(film.country)!;
  return `<div class="home" style="--backdrop: url(https://i.ytimg.com/vi/${film.trailer}/hqdefault.jpg)">
    <header class="home-head">
      <a href="/" data-link class="brand"><img src="/logo.svg" alt="">私の映画館</a>
      <a href="/world" data-link class="to-world">世界地図から探す →</a>
    </header>
    <main class="feature">
      <img class="feature-poster" src="/posters/${film.id}.jpg" alt="${esc(film.title)}のポスター">
      <div class="feature-info">
        <p class="kicker">${country.name}・${film.year}</p>
        <h2>${esc(film.title)}</h2>
        <p class="meta">監督 ${esc(film.directors.join('、'))}</p>
        <p class="cast">出演 ${esc(film.cast)}</p>
        ${tagList(film)}
        <div class="actions">
          <a class="watch" href="${filmPath(film)}" data-link>▶ 予告編を観る</a>
          <button class="shuffle" type="button">別の一本</button>
          <a class="more" href="${filmPath(sameCountry[0])}" data-link>${country.name}の${sameCountry.length}作品 →</a>
        </div>
        ${filmLinks(film)}
      </div>
    </main>
    <footer class="others"><span>こちらもおすすめ</span>${sample(MORE, film).map(other =>
      `<a href="${filmPath(other)}" data-link title="${esc(other.title)}（${other.year}）"><img src="/posters/${other.id}.jpg" alt="${esc(other.title)}"></a>`).join('')}</footer>
  </div>`;
}
