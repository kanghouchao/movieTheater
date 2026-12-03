import { countries, films, tagWiki } from '../data.ts';
import { esc, filmPath, tagPath } from '../format.ts';

const byYear = films.toSorted((a, b) => a.year - b.year);

/** 标签页：该标签下的全部电影（按年份），顶部可切换到其他标签，并链到维基百科的类型条目 */
export function showTagPage(root: HTMLElement, tag: string) {
  const list = byYear.filter(film => film.tags.includes(tag));
  root.innerHTML = `<div class="tag-page">
    <a href="/" data-link class="back">← トップへ</a>
    <h1>${esc(tag)}</h1>
    <p class="sub">${list.length}作品・<a href="https://ja.wikipedia.org/wiki/${encodeURIComponent(tagWiki[tag])}" target="_blank" rel="noopener">ウィキペディア「${esc(tagWiki[tag])}」↗</a></p>
    <nav class="tag-switch" aria-label="タグ">${Object.keys(tagWiki).map(other =>
      `<a href="${tagPath(other)}" data-link${other === tag ? ' aria-current="page"' : ''}>${esc(other)}<small>${films.filter(f => f.tags.includes(other)).length}</small></a>`).join('')}</nav>
    <div class="tag-grid">${list.map(film => `<a class="tag-film" href="${filmPath(film)}" data-link>
      <img src="/posters/${film.id}.jpg" alt="" loading="lazy">
      <b>${esc(film.title)}</b>
      <small>${film.year}・${countries[film.country].name}</small>
    </a>`).join('')}</div>
  </div>`;
  window.scrollTo(0, 0);
}
