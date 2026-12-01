import Globe from 'globe.gl';
import { MeshPhongMaterial, Raycaster, type Sprite, Vector2, Vector3 } from 'three';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import { countries, filmsByCountry } from '../data.ts';
import { createDirectorFigure, FIGURE_ASPECT } from './director-figure.ts';

/** 地球上的一个剪影：单个国家，或屏幕上挤在一起被合并的几个国家 */
interface Figure {
  sprite: Sprite;
  codes: string[];
  lat: number;
  lng: number;
  anchor: Vector3;
  tooltip: string;
}

const SURFACE = 0.006;
const FLY_MS = 800;
const IDLE_MS = 8000;
const filmCount = (code: string) => filmsByCountry.get(code)?.length ?? 0;

export function createGlobeView(root: HTMLElement, navigate: (path: string) => void) {
  root.hidden = false; // 先显示容器，否则下面量到的宽高都是 0
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const topology = world as unknown as Topology<{ countries: GeometryCollection }>;
  // 有电影的国家用暖色点亮，像被放映机的光照到
  const lit = new Set(Object.values(countries).flatMap(c => c.iso));
  const isLit = (d: object) => lit.has((d as { id?: string }).id ?? '');

  const globe = new Globe(root, { rendererConfig: { antialias: true } })
    .backgroundColor('#05070c')
    .showAtmosphere(true)
    .atmosphereColor('#5b7fbf')
    .atmosphereAltitude(0.18)
    .globeMaterial(new MeshPhongMaterial({ color: '#0b1222', shininess: 4 }))
    .polygonsData(feature(topology, topology.objects.countries).features)
    .polygonCapColor(d => isLit(d) ? '#312a21' : '#191f2f')
    .polygonSideColor(() => 'rgba(0,0,0,0)')
    .polygonStrokeColor(d => isLit(d) ? '#7a6442' : '#2c364b')
    .polygonAltitude(SURFACE)
    .polygonsTransitionDuration(0)
    .enablePointerInteraction(false); // 剪影的悬停和点击自己处理，省掉 globe.gl 每帧对所有国家多边形的射线检测

  globe.renderer().setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = globe.scene();
  const radius = globe.getGlobeRadius();

  const makeFigure = (codes: string[], lat: number, lng: number, sprite: Sprite, tooltip: string): Figure => {
    const { x, y, z } = globe.getCoords(lat, lng, SURFACE);
    sprite.position.set(x, y, z);
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, codes, lat, lng, anchor: sprite.position, tooltip };
  };

  const singles = spreadSharedCapitals().map(({ code, lng }) => {
    const country = countries[code];
    return makeFigure([code], country.lat, lng, createDirectorFigure(country.name, filmCount(code), { historical: country.historical }), `${country.name}・${filmCount(code)}作品`);
  }).sort((a, b) => filmCount(b.codes[0]) - filmCount(a.codes[0]));

  const groups = new Map<string, Figure>();
  const groupOf = (members: Figure[]) => {
    const key = members.map(m => m.codes[0]).sort().join(',');
    if (!groups.has(key)) {
      const codes = members.map(m => m.codes[0]);
      const lat = members.reduce((sum, m) => sum + m.lat, 0) / members.length;
      const lng = members.reduce((sum, m) => sum + m.lng, 0) / members.length;
      const films = codes.reduce((sum, code) => sum + filmCount(code), 0);
      const names = codes.map(code => countries[code].name).join('、');
      groups.set(key, makeFigure(codes, lat, lng, createDirectorFigure(`${codes.length}か国`, films, { group: true }), `${names}・${films}作品`));
    }
    return groups.get(key)!;
  };

  // ---- 每帧：判断地平线、按屏幕位置合并重叠的剪影、设置大小 ----
  let shown: Figure[] = [];
  let hovered: Figure | undefined;
  let focusedCode: string | undefined; // 胶片条上悬停的电影所属国家
  const projected = new Vector3();
  const toScreen = (anchor: Vector3) => {
    projected.copy(anchor).project(globe.camera());
    return { x: (projected.x + 1) / 2 * root.clientWidth, y: (1 - projected.y) / 2 * root.clientHeight };
  };

  const lastGroup = new Map<Figure, number>(); // 上一帧每个国家所在的组号（单独站着的不记）
  const layout = () => {
    const camera = globe.camera().position;
    // 屏幕上的像素高度：拉远时小一些，拉近时大一些，但不随距离线性缩放；窄屏整体缩小
    const narrow = Math.min(1, root.clientWidth / 900);
    const heightPx = Math.min(150, Math.max(84, 200 / globe.pointOfView().altitude)) * (0.6 + 0.4 * narrow);
    const widthPx = heightPx * FIGURE_ASPECT;

    // 剪影不做深度测试（否则视野中央的剪影贴着地表会被地球挡住），改成自己判断是否在地平线以内
    const front = singles.filter(f => f.anchor.dot(camera) > radius * radius);
    // 反复合并屏幕上重叠的两组，直到没有重叠；组的位置取成员经纬度的平均（和群像实际站的位置一致）
    const clusters = front.map(f => ({ members: [f], at: toScreen(f.anchor) }));
    // 缓冲带：上一帧已经在同一组的，要拉开到 1.35 倍距离才拆开；否则卡在临界距离时会一帧合并、一帧拆开地来回跳
    const wasTogether = (a: Figure[], b: Figure[]) => a.some(x => b.some(y => lastGroup.get(x) !== undefined && lastGroup.get(x) === lastGroup.get(y)));
    const overlaps = (a: { x: number; y: number }, b: { x: number; y: number }, slack: number) =>
      Math.abs(a.x - b.x) < widthPx * 0.95 * slack && Math.abs(a.y - b.y) < heightPx * 0.7 * slack;
    for (let merged = true; merged;) {
      merged = false;
      for (let i = 0; i < clusters.length && !merged; i++) {
        for (let j = i + 1; j < clusters.length && !merged; j++) {
          const slack = wasTogether(clusters[i].members, clusters[j].members) ? 1.35 : 1;
          if (!overlaps(clusters[i].at, clusters[j].at, slack)) continue;
          const members = [...clusters[i].members, ...clusters[j].members];
          const lat = members.reduce((sum, m) => sum + m.lat, 0) / members.length;
          const lng = members.reduce((sum, m) => sum + m.lng, 0) / members.length;
          const { x, y, z } = globe.getCoords(lat, lng, SURFACE);
          clusters[i] = { members, at: toScreen(new Vector3(x, y, z)) };
          clusters.splice(j, 1);
          merged = true;
        }
      }
    }
    const next = clusters.map(c => c.members.length === 1 ? c.members[0] : groupOf(c.members));
    lastGroup.clear();
    clusters.forEach((c, i) => { if (c.members.length > 1) c.members.forEach(m => lastGroup.set(m, i)); });

    for (const figure of shown) figure.sprite.visible = false;
    shown = next;
    if (hovered && !shown.includes(hovered)) setHovered(undefined);
    for (const figure of shown) {
      const emphasized = figure === hovered || (focusedCode !== undefined && figure.codes.includes(focusedCode));
      const height = heightPx * (emphasized ? 1.15 : 1) / (1.07 * root.clientHeight);
      figure.sprite.scale.set(height * FIGURE_ASPECT, height, 1);
      figure.sprite.renderOrder = emphasized ? 1 : 0;
      figure.sprite.visible = true;
      // three.js 在调用 scene.onBeforeRender 之前就已经算好了世界矩阵，这里改的缩放（以及刚新建的群像的位置）
      // 不手动刷新的话要到下一帧才生效：新群像会以原点、缩放 1（约一屏高）画出一帧，表现为页面上方闪过一张巨大票根
      figure.sprite.updateMatrixWorld();
    }
  };
  // 每帧渲染前更新（拖动、缩放、镜头动画、自转都覆盖到）
  scene.onBeforeRender = layout;

  // ---- 自转：空闲时转，交互时停，停手一段时间后继续 ----
  const controls = globe.controls();
  controls.minDistance = 115; // 高度 0.15：所有首都（包括巴黎和伦敦、莫斯科的苏联和俄罗斯）在这个距离都能分开
  controls.maxDistance = 600;
  controls.autoRotateSpeed = 0.6;
  let idleTimer: number | undefined;
  const stopRotating = () => {
    controls.autoRotate = false;
    clearTimeout(idleTimer);
  };
  const rotateLater = (ms = IDLE_MS) => {
    clearTimeout(idleTimer);
    if (!reducedMotion) idleTimer = window.setTimeout(() => { controls.autoRotate = true; }, ms);
  };
  controls.addEventListener('start', stopRotating);
  controls.addEventListener('end', () => rotateLater());

  // ---- 悬停和点击（globe.gl 的点击依赖节流过的悬停检测，手机上快速轻点经常判成没点中，所以自己做） ----
  const tooltip = document.createElement('div');
  tooltip.className = 'globe-tooltip';
  tooltip.hidden = true;
  document.body.append(tooltip);

  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const figureAt = (e: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    ndc.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(ndc, globe.camera());
    const hits = raycaster.intersectObjects(shown.map(f => f.sprite), false).map(hit => shown.find(f => f.sprite === hit.object)!);
    return hovered && hits.includes(hovered) ? hovered : hits[0]; // 重叠时优先选当前高亮（画在最上层）的那个
  };
  function setHovered(figure: Figure | undefined) {
    if (figure === hovered) return;
    hovered = figure;
    root.style.cursor = figure ? 'pointer' : '';
    tooltip.hidden = !figure;
    if (figure) {
      tooltip.textContent = figure.tooltip;
      stopRotating();
    } else if (!flying) {
      rotateLater(2000);
    }
  }

  let flying = false;
  let povBeforeEnter: { lat: number; lng: number; altitude: number } | undefined;
  const flyTo = (figure: Figure, altitude: number) => {
    globe.pointOfView({ lat: figure.lat, lng: figure.lng, altitude }, reducedMotion ? 0 : FLY_MS);
  };
  const activate = (figure: Figure) => {
    stopRotating();
    const { altitude } = globe.pointOfView();
    if (figure.codes.length > 1) {
      // 群像：飞过去拉近，让成员在屏幕上分开；拉到最近还分不开的话，再点一次继续拉
      flyTo(figure, Math.max(0.15, altitude * 0.4));
      rotateLater();
      return;
    }
    flying = true;
    povBeforeEnter = globe.pointOfView();
    flyTo(figure, Math.min(altitude, 1.1));
    setTimeout(() => {
      flying = false;
      navigate(`/country/${figure.codes[0]}`);
    }, reducedMotion ? 0 : FLY_MS);
  };

  let pressedAt: { x: number; y: number } | undefined;
  root.addEventListener('pointerdown', e => { pressedAt = { x: e.clientX, y: e.clientY }; });
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || flying) return;
    setHovered(figureAt(e));
    tooltip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`;
  });
  root.addEventListener('pointerleave', () => setHovered(undefined));
  root.addEventListener('pointerup', e => {
    if (flying || !pressedAt || Math.hypot(e.clientX - pressedAt.x, e.clientY - pressedAt.y) > 6) return; // 拖动不算点击
    const figure = figureAt(e);
    if (figure) activate(figure);
  });

  const resize = () => globe.width(root.clientWidth).height(root.clientHeight);
  window.addEventListener('resize', resize);
  resize();
  // 竖屏时拉远，让整个地球横向放得下
  const portrait = Math.max(1, (root.clientHeight / root.clientWidth) * 0.75);
  globe.pointOfView({ lat: 30, lng: 80, altitude: 2.4 * portrait });

  return {
    show() {
      root.hidden = false;
      resize();
      // 从国家页回来：回到点击之前的视角
      if (povBeforeEnter) globe.pointOfView(povBeforeEnter);
      povBeforeEnter = undefined;
      globe.resumeAnimation();
      rotateLater(1500);
    },
    /** 胶片条悬停：地球转到该国并放大它的剪影；传 undefined 取消 */
    focus(code: string | undefined) {
      if (code === focusedCode) return;
      focusedCode = code;
      if (!code) return rotateLater(2000);
      stopRotating();
      globe.pointOfView({ lat: countries[code].lat, lng: countries[code].lng }, reducedMotion ? 0 : 900);
    },
    hide() {
      root.hidden = true;
      setHovered(undefined);
      stopRotating();
      globe.pauseAnimation();
    },
  };
}

/** 首都重合的国家（苏联和俄罗斯都在莫斯科）沿经度错开并排站 */
function spreadSharedCapitals() {
  const byPoint = Map.groupBy(Object.keys(countries), code => `${countries[code].lat},${countries[code].lng}`);
  return [...byPoint.values()].flatMap(codes => codes.map((code, i) => ({
    code,
    lng: countries[code].lng + (i - (codes.length - 1) / 2) * 3,
  })));
}
