import { countries, filmsByCountry } from '../data.ts';
import type { Film } from '../types.ts';

const esc = (text: string) => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const filmPath = (film: Film) => `/country/${film.country}/${film.id}`;

/**
 * 国家页：中间是预告片舞台，片单按年份交替排在左右两侧；窄屏时舞台在上、片单在下。
 * 同一国家内切换电影只替换舞台，不重绘整页（保持滚动位置）。
 */
export function showCountryPage(root: HTMLElement, code: string, filmId: string | undefined, navigate: (path: string, replace?: boolean) => void) {
  const films = filmsByCountry.get(code)!;
  const film = films.find(f => f.id === filmId);
  if (!film) return navigate(filmPath(films[0]), true);

  if (root.dataset.country !== code) {
    root.dataset.country = code;
    root.innerHTML = layout(code, films);
    root.onclick = event => {
      const pick = (event.target as Element).closest<HTMLAnchorElement>('a.pick');
      if (pick && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
        event.preventDefault();
        history.replaceState(null, '', pick.getAttribute('href'));
        select(root, films.find(f => f.id === pick.dataset.film)!, true);
        return;
      }
      const facade = (event.target as Element).closest<HTMLButtonElement>('button.facade');
      if (facade) facade.replaceWith(player(facade.dataset.trailer!, true));
    };
    window.scrollTo(0, 0);
  }
  select(root, film, false);
}

function select(root: HTMLElement, film: Film, autoplay: boolean) {
  root.querySelector('.stage')!.innerHTML = stage(film, autoplay);
  root.querySelectorAll('a.pick').forEach(pick => pick.setAttribute('aria-current', String(pick.getAttribute('data-film') === film.id)));
  document.title = `${film.title}｜${countries[film.country].name}｜私の映画帖`;
  // 窄屏时片单在舞台下方，选完把舞台滚回视野
  if (autoplay && matchMedia('(max-width: 899px)').matches) root.querySelector('.stage')!.scrollIntoView({ behavior: 'smooth' });
}

function layout(code: string, films: Film[]) {
  const country = countries[code];
  const rows = Math.max(1, Math.ceil(films.length / 2));
  return `<main class="country">
    <header class="country-head">
      <a href="/" data-link class="back">← 地球に戻る</a>
      <h1>${esc(country.name)}</h1>
      <p class="sub">${country.historical ? '旧国・' : ''}${esc(country.capital)}・${films.length}作品</p>
    </header>
    <div class="theater" style="--rows: ${rows}">
      <section class="stage-cell"><div class="stage" aria-live="polite"></div></section>
      ${films.map((film, i) => `<a class="pick ${i % 2 ? 'right' : 'left'}" href="${filmPath(film)}" data-film="${film.id}">
        <img src="/posters/${film.id}.jpg" alt="" loading="lazy">
        <span><b>${esc(film.title)}</b><small>${film.year}・${esc(film.directors.join('、'))}</small></span>
      </a>`).join('')}
    </div>
  </main>`;
}

function stage(film: Film, autoplay: boolean) {
  const screen = film.trailer
    ? autoplay ? player(film.trailer, true).outerHTML : facade(film)
    : `<div class="no-trailer"><img src="/posters/${film.id}.jpg" alt="${esc(film.title)}のポスター"><p>予告編は見つかりませんでした</p></div>`;
  return `<div class="screen">${screen}</div>
    <div class="info">
      <h2>${esc(film.title)}</h2>
      <p class="meta">${film.year}年・監督 ${esc(film.directors.join('、'))}</p>
      <p class="cast">出演 ${esc(film.cast)}</p>
      <nav class="links">${links(film).map(([label, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${label} ↗</a>`).join('')}</nav>
    </div>`;
}

/** 先显示缩略图，点了才加载 YouTube（省流量，也不在打开页面时就向 YouTube 发请求） */
function facade(film: Film) {
  return `<button class="facade" data-trailer="${film.trailer}" aria-label="${esc(film.title)}の予告編を再生">
    <img src="https://i.ytimg.com/vi/${film.trailer}/hqdefault.jpg" alt="">
    <span class="play" aria-hidden="true"></span>
  </button>`;
}

function player(trailer: string, autoplay: boolean) {
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${trailer}?rel=0&playsinline=1${autoplay ? '&autoplay=1' : ''}`;
  iframe.title = '予告編';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  return iframe;
}

function links(film: Film): [string, string][] {
  const query = `${film.search ?? film.title} ${film.directors[0]}`;
  const result: [string, string][] = [
    ['ウィキペディア', `https://${film.wikiLang}.wikipedia.org/wiki/${encodeURIComponent(film.wiki)}`],
    ['東京の上映情報', `https://www.google.co.jp/search?q=${encodeURIComponent(`${query} 東京 上映スケジュール`)}`],
    ['アマゾン', `https://www.amazon.co.jp/s?k=${encodeURIComponent(`${query} DVD`)}`],
  ];
  if (film.streaming) result.push(['ネットフリックスで観る', film.streaming]);
  return result;
}
