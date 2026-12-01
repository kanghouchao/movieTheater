import { countries, films } from './data.ts';

const SPEED = 24; // 自动滚动速度，像素/秒
const RESUME_MS = 3000; // 手指滑动或滚轮之后，停多久再继续自动走

/**
 * 首页底部的胶片条：全部海报按年份排成一条，自动缓慢横向滚动，也可以用手指或滚轮手动滑。
 * 鼠标悬停时暂停，并通知地球转到该片的国家；点击直接进入那部电影。
 */
export function renderFilmstrip(root: HTMLElement, onFocus: (code: string | undefined) => void) {
  const sorted = films.toSorted((a, b) => a.year - b.year);
  const frames = (duplicate: boolean) => sorted.map(film => `<a class="frame" href="/country/${film.country}/${film.id}" data-link data-country="${film.country}"
      title="${film.title}（${film.year}・${countries[film.country].name}）"${duplicate ? ' aria-hidden="true" tabindex="-1"' : ''}>
      <img src="/posters/${film.id}.jpg" alt="${duplicate ? '' : film.title}" loading="lazy" draggable="false">
    </a>`).join('');
  // 整条复制一份接在后面：滚过第一份的长度时退回同样的距离，看起来是无缝循环
  root.innerHTML = `<div class="reel"><div class="track">${frames(false)}${frames(true)}</div></div>`;
  const reel = root.querySelector<HTMLElement>('.reel')!;
  const second = root.querySelector<HTMLElement>('.frame[aria-hidden]')!;
  const loopWidth = () => second.offsetLeft - reel.querySelector<HTMLElement>('.frame')!.offsetLeft;

  // ---- 自动滚动：逐帧推进 scrollLeft（不用 CSS 动画，这样手指滑动和自动滚动不冲突） ----
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let position = 0; // 浮点累计，scrollLeft 可能被取整，速度慢时直接累加会停住
  let pausedUntil = 0;
  let hovering = false;
  let lastSet = -1;
  let lastTime = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    if (!reducedMotion && !hovering && now > pausedUntil && reel.offsetParent) {
      position += SPEED * dt;
      const loop = loopWidth();
      if (position >= loop) position -= loop;
      reel.scrollLeft = position;
      lastSet = reel.scrollLeft;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // 用户自己滑的：接着从用户停下的位置走，并暂停一会儿
  reel.addEventListener('scroll', () => {
    if (Math.abs(reel.scrollLeft - lastSet) <= 1) return;
    const loop = loopWidth();
    if (reel.scrollLeft >= loop) reel.scrollLeft -= loop;
    position = lastSet = reel.scrollLeft;
    pausedUntil = performance.now() + RESUME_MS;
  }, { passive: true });
  reel.addEventListener('pointerdown', () => { pausedUntil = performance.now() + RESUME_MS; });

  // ---- 悬停：暂停，并让地球转到该国 ----
  let timer: number | undefined;
  const focusLater = (code: string | undefined) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => onFocus(code), code ? 120 : 300); // 扫过多张海报时不让地球来回乱转
  };
  root.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    hovering = true;
    const frame = (e.target as Element).closest<HTMLElement>('.frame');
    if (frame) focusLater(frame.dataset.country);
  });
  root.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    hovering = false;
    focusLater(undefined);
  });
}
