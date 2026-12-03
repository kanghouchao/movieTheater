import { countries, films, filmsByCountry } from '../data.ts';
import { esc, filmPath } from '../format.ts';
import type { Film } from '../types.ts';

/** 有预告片的电影才上首页：背景用预告片缩略图，按钮直接去看预告 */
const showings = films.filter(film => film.trailer);
const DAY_MS = 86_400_000;
const UPCOMING = 5;

/** 按本地日期轮换，同一天打开看到同一部 */
const todayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY_MS) % showings.length;

/**
 * 首页「本日の上映」：整屏只放一部电影，每天换一部；可以随机换一部。
 * 底部「次回上映」是接下来几天要放的片子。
 */
export function showHomePage(root: HTMLElement) {
  render(root, todayIndex());
  root.onclick = event => {
    if (!(event.target as Element).closest('.shuffle')) return;
    const current = Number(root.querySelector<HTMLElement>('.home')!.dataset.index);
    let next = current;
    while (next === current) next = Math.floor(Math.random() * showings.length);
    render(root, next);
  };
}

function render(root: HTMLElement, index: number) {
  const film = showings[index];
  root.innerHTML = layout(film, index);
  window.scrollTo(0, 0);
}

function layout(film: Film, index: number) {
  const country = countries[film.country];
  const sameCountry = filmsByCountry.get(film.country)!;
  const upcoming = Array.from({ length: UPCOMING }, (_, i) => showings[(index + i + 1) % showings.length]);
  return `<div class="home" data-index="${index}" style="--backdrop: url(https://i.ytimg.com/vi/${film.trailer}/hqdefault.jpg)">
    <header class="home-head">
      <a href="/" data-link class="brand"><img src="/logo.svg" alt="">私の映画館</a>
      <a href="/world" data-link class="to-world">世界地図から探す →</a>
    </header>
    <main class="feature">
      <img class="feature-poster" src="/posters/${film.id}.jpg" alt="${esc(film.title)}のポスター">
      <div class="feature-info">
        <p class="kicker"><span>本日の上映</span>${country.name}・${film.year}</p>
        <h2>${esc(film.title)}</h2>
        <p class="meta">監督 ${esc(film.directors.join('、'))}</p>
        <p class="cast">出演 ${esc(film.cast)}</p>
        <div class="actions">
          <a class="watch" href="${filmPath(film)}" data-link>▶ 予告編を観る</a>
          <button class="shuffle" type="button">別の一本</button>
          <a class="more" href="${filmPath(sameCountry[0])}" data-link>${country.name}の${sameCountry.length}作品 →</a>
        </div>
      </div>
    </main>
    <footer class="upcoming"><span>次回上映</span>${upcoming.map(next =>
      `<a href="${filmPath(next)}" data-link title="${esc(next.title)}（${next.year}）"><img src="/posters/${next.id}.jpg" alt="${esc(next.title)}"></a>`).join('')}</footer>
  </div>`;
}
