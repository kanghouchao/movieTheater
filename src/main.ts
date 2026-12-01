import './style.css';
import { countries, films } from './data.ts';
import { showCountryPage } from './country/page.ts';
import { renderFilmstrip } from './filmstrip.ts';

const globeRoot = document.querySelector<HTMLElement>('#globe')!;
const pageRoot = document.querySelector<HTMLElement>('#page')!;

// 地球只在第一次进入首页时加载（three.js 体积大），之后常驻，返回时保持原来的角度
let globeView: Promise<{ show(): void; hide(): void; focus(code: string | undefined): void }> | undefined;
const loading = document.querySelector<HTMLElement>('#loading')!;
const loadGlobe = () => (globeView ??= (() => {
  loading.hidden = false;
  return import('./globe/view.ts')
    .then(m => m.createGlobeView(globeRoot, navigate))
    .finally(() => { loading.hidden = true; });
})());

export function navigate(path: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  route();
}

async function route() {
  const [, code, filmId] = location.pathname.match(/^\/country\/([a-z]+)(?:\/(tt\d+))?\/?$/) ?? [];
  if (code && countries[code]) {
    globeView?.then(view => view.hide());
    pageRoot.hidden = false;
    showCountryPage(pageRoot, code, filmId, navigate);
    return;
  }
  if (location.pathname !== '/') return navigate('/', true);
  pageRoot.hidden = true;
  pageRoot.replaceChildren();
  delete pageRoot.dataset.country;
  document.title = '私の映画帖';
  (await loadGlobe()).show();
}

document.addEventListener('click', event => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-link]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  navigate(link.getAttribute('href')!);
});
const years = films.map(film => film.year);
document.querySelector('.masthead .stats')!.textContent =
  `${films.length}作品・${Object.keys(countries).length}か国・${Math.min(...years)}–${Math.max(...years)}`;
renderFilmstrip(document.querySelector('.filmstrip')!, code => globeView?.then(view => view.focus(code)));

window.addEventListener('popstate', route);
// 图片加载完再淡入（load 不冒泡，所以在捕获阶段统一监听）
document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement) event.target.classList.add('loaded');
}, true);
route();
