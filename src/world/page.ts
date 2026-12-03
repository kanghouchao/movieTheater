import { countries, films, filmsByCountry } from '../data.ts';
import { esc, filmPath } from '../format.ts';

/**
 * 世界地图页的国家索引：按作品数从多到少列出国名和海报，地球（globe/view.ts）固定在旁边。
 * 鼠标停在某个国家上，地球转到那里；离开后恢复自转。
 */
export function showWorldIndex(root: HTMLElement, onFocus: (code: string | undefined) => void) {
  const years = films.map(film => film.year);
  const list = [...filmsByCountry].toSorted((a, b) => b[1].length - a[1].length);
  root.innerHTML = `<div class="world">
    <header class="world-head">
      <a href="/" data-link class="back">← 本日の上映</a>
      <h1>世界地図</h1>
      <p class="stats">${films.length}作品・${Object.keys(countries).length}か国・${Math.min(...years)}–${Math.max(...years)}</p>
      <p class="hint">人影をクリックして、その国の映画へ</p>
    </header>
    <ol class="country-index">${list.map(([code, countryFilms]) => `<li data-country="${code}">
      <a class="country-name" href="${filmPath(countryFilms[0])}" data-link><span>${countries[code].name}</span><small>${countryFilms.length}</small></a>
      <div class="country-posters">${countryFilms.map(film =>
        `<a href="${filmPath(film)}" data-link title="${esc(film.title)}（${film.year}）"><img src="/posters/${film.id}.jpg" alt="${esc(film.title)}" loading="lazy"></a>`).join('')}</div>
    </li>`).join('')}</ol>
  </div>`;

  let timer: number | undefined;
  const focusLater = (code: string | undefined) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => onFocus(code), code ? 120 : 400); // 扫过多行时不让地球来回乱转
  };
  const index = root.querySelector<HTMLElement>('.country-index')!;
  index.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const item = (e.target as Element).closest<HTMLElement>('li[data-country]');
    if (item) focusLater(item.dataset.country);
  });
  index.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') focusLater(undefined);
  });
}
