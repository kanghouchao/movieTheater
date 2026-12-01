import { CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial } from 'three';

export const FIGURE_ASPECT = 256 / 276;
const W = 256;
const H = 276;
const PLATE_TOP = 196;
const FONT = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif';

/**
 * 导演剪影：站在电影票根上的人形。底边中点贴在地表，始终朝向镜头，
 * 屏幕上的大小不随距离变化（由调用方按缩放程度设置 scale）。
 * group 为 true 时画三人并排的群像，用于屏幕上挤在一起、被合并的几个国家。
 */
export function createDirectorFigure(label: string, filmCount: number, options: { historical?: boolean; group?: boolean } = {}): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  if (options.group) {
    drawFigure(ctx, -58, 0.56, '#b98a4f');
    drawFigure(ctx, 58, 0.56, '#b98a4f');
    drawFigure(ctx, 0, 0.66, '#e0a458');
  } else {
    drawFigure(ctx, 0, 0.7, '#e0a458');
  }
  drawTicket(ctx, label, filmCount, options.historical ?? false);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
  const sprite = new Sprite(material);
  sprite.center.set(0.5, 0);
  return sprite;
}

/** 以名牌顶边中点为脚底，画一个戴贝雷帽、举扩音器的人形；原始坐标系里人高约 290 */
function drawFigure(ctx: CanvasRenderingContext2D, dx: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(W / 2 + dx, PLATE_TOP);
  ctx.scale(scale, scale);
  ctx.translate(-124, -318);
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(224, 164, 88, .55)';
  ctx.shadowBlur = 14;
  const body = new Path2D();
  // 头和贝雷帽
  body.arc(124, 92, 27, 0, Math.PI * 2);
  body.ellipse(118, 66, 30, 11, -0.18, 0, Math.PI * 2);
  body.moveTo(123, 56); body.arc(118, 56, 5, 0, Math.PI * 2);
  // 身体（长外套）
  body.moveTo(92, 132);
  body.quadraticCurveTo(124, 120, 156, 132);
  body.lineTo(166, 236);
  body.lineTo(82, 236);
  body.closePath();
  // 腿
  body.rect(98, 234, 22, 84);
  body.rect(128, 234, 22, 84);
  // 左臂自然下垂
  body.moveTo(92, 136); body.lineTo(76, 214); body.lineTo(90, 218); body.lineTo(102, 150); body.closePath();
  // 右臂举起扩音器
  body.moveTo(152, 136); body.lineTo(186, 112); body.lineTo(194, 124); body.lineTo(160, 154); body.closePath();
  body.moveTo(184, 104); body.lineTo(226, 78); body.lineTo(238, 132); body.lineTo(196, 122); body.closePath();
  ctx.fill(body);
  ctx.restore();
}

/** 电影票根样式的名牌：左右两侧半圆缺口，右边一截是用打孔线隔开的存根，写作品数 */
function drawTicket(ctx: CanvasRenderingContext2D, label: string, count: number, historical: boolean) {
  const x = 4, y = PLATE_TOP + 2, w = W - 8, h = H - PLATE_TOP - 6;
  const stubX = x + w - 64;
  ctx.save();
  ctx.fillStyle = historical ? '#c9c3b6' : '#efe5cf';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  // 缺口和打孔线：直接从纸上挖掉
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(x, y + h / 2, 10, 0, Math.PI * 2);
  ctx.arc(x + w, y + h / 2, 10, 0, Math.PI * 2);
  ctx.fill();
  for (let py = y + 8; py < y + h - 4; py += 10) {
    ctx.beginPath();
    ctx.arc(stubX, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e1a13';
  fitText(ctx, label, (stubX + x) / 2 + 3, y + h / 2, stubX - x - 26);
  ctx.fillStyle = historical ? '#5d5850' : '#9c3a22';
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText(String(count), (stubX + x + w) / 2, y + h / 2 - 9);
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText('作品', (stubX + x + w) / 2, y + h / 2 + 19);
}

/** 一行放得下就一行（最小 24px），否则从中间断成两行 */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number) {
  for (let px = 38; px >= 24; px--) {
    ctx.font = `700 ${px}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth) return ctx.fillText(text, x, y);
  }
  const half = Math.ceil(text.length / 2);
  const lines = [text.slice(0, half), text.slice(half)];
  let px = 26;
  do {
    ctx.font = `700 ${px}px ${FONT}`;
  } while (Math.max(...lines.map(l => ctx.measureText(l).width)) > maxWidth && --px > 12);
  ctx.fillText(lines[0], x, y - px * 0.6);
  ctx.fillText(lines[1], x, y + px * 0.6);
}
