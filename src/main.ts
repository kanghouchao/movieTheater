import './style.css';
import { countries, tagWiki } from './data.ts';
import { showCountryPage } from './country/page.ts';
import { showHomePage } from './home/page.ts';
import { showTagPage } from './tag/page.ts';
import { showWorldIndex } from './world/page.ts';

const globeRoot = document.querySelector<HTMLElement>('#globe')!;
const pageRoot = document.querySelector<HTMLElement>('#page')!;

// 地球只在第一次进入世界地图页时加载（three.js 体积大），之后常驻，返回时保持原来的角度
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

/** #page 里放的是哪一页；国家页在同一国家内切换电影时不重绘，所以要记住 */
function enter(view: 'home' | 'world' | 'country' | 'tag') {
  if (pageRoot.dataset.view !== view) {
    pageRoot.replaceChildren();
    pageRoot.onclick = null;
    delete pageRoot.dataset.country;
  }
  pageRoot.dataset.view = view;
  pageRoot.hidden = false;
}

/** 手输的坏 URL（如 %E0）会让 decodeURIComponent 抛错，当作不存在的页面 */
function decodePath(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return undefined;
  }
}

async function route() {
  const path = location.pathname.replace(/\/$/, '') || '/';
  const [, code, filmId] = path.match(/^\/country\/([a-z]+)(?:\/(tt\d+))?$/) ?? [];
  if (code && countries[code]) {
    globeView?.then(view => view.hide());
    enter('country');
    showCountryPage(pageRoot, code, filmId, navigate);
    return;
  }
  const [, encodedTag] = path.match(/^\/tag\/([^/]+)$/) ?? [];
  const tag = encodedTag && decodePath(encodedTag);
  if (tag && tagWiki[tag]) {
    globeView?.then(view => view.hide());
    enter('tag');
    document.title = `${tag}｜私の映画館`;
    showTagPage(pageRoot, tag);
    return;
  }
  if (path === '/world') {
    const entering = pageRoot.dataset.view !== 'world';
    enter('world');
    document.title = '世界地図｜私の映画館';
    if (entering) showWorldIndex(pageRoot, code => globeView?.then(view => view.focus(code)));
    (await loadGlobe()).show();
    return;
  }
  if (path !== '/') return navigate('/', true);
  globeView?.then(view => view.hide());
  enter('home');
  document.title = '私の映画館';
  showHomePage(pageRoot);
}

document.addEventListener('click', event => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-link]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  navigate(link.getAttribute('href')!);
});

window.addEventListener('popstate', route);
// 图片加载完再淡入（load 不冒泡，所以在捕获阶段统一监听）
document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement) event.target.classList.add('loaded');
}, true);
route();
