import type { Film } from './types.ts';

export const esc = (text: string) => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const filmPath = (film: Film) => `/country/${film.country}/${film.id}`;
export const tagPath = (tag: string) => `/tag/${encodeURIComponent(tag)}`;

/** 类型标签，每个链到站内该标签的作品一览 */
export function tagList(film: Film) {
  return `<ul class="tags">${film.tags.map(tag => `<li><a href="${tagPath(tag)}" data-link>${esc(tag)}</a></li>`).join('')}</ul>`;
}

/** 维基百科和外部搜索链接 */
export function filmLinks(film: Film) {
  const query = `${film.search ?? film.title} ${film.directors[0]}`;
  const links: [string, string][] = [
    ['ウィキペディア', `https://${film.wikiLang}.wikipedia.org/wiki/${encodeURIComponent(film.wiki)}`],
    ['東京の上映情報', `https://www.google.co.jp/search?q=${encodeURIComponent(`${query} 東京 上映スケジュール`)}`],
    ['アマゾン', `https://www.amazon.co.jp/s?k=${encodeURIComponent(`${query} DVD`)}`],
  ];
  if (film.streaming) links.push(['ネットフリックスで観る', film.streaming]);
  return `<nav class="links">${links.map(([label, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener">${label} ↗</a>`).join('')}</nav>`;
}
