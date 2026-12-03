# 私の映画館

看过且喜欢的电影。首页随机推荐一部；`/world` 按导演国籍把它们放在 3D 地球上。Vite + TypeScript，发布为 Cloudflare Workers 静态站点（https://kangline.ccwu.cc）。

## 命令

```bash
npm install          # 首次
npm run dev          # 本地开发
npm run check        # 只校验数据和类型
npm run preview      # 构建后用 wrangler 本地模拟线上
npm run deploy       # 构建并发布（首次需 npx wrangler login）
```

## 维护数据

- `data/films.json`：电影。`id` 是 IMDb 编号，海报放 `public/posters/<id>.jpg`。`country` 是**导演在上映当年的国籍**。`tags` 是类型标签，必须是 `data/tags.json` 里有的。`trailer` 是 YouTube 视频 ID，可省略。
- `data/tags.json`：标签 → 日文维基百科的类型条目名（标签页 `/tag/<标签>` 上链过去）。新标签先加在这里。
- `data/countries.json`：国家。坐标是（当时的）首都；`historical: true` 表示已不存在的国家；`iso` 是地球上要点亮的国界（ISO 数字代码，见 `src/types.ts`）。

字段定义见 `src/types.ts`。构建前会自动校验，数据有误时构建失败并列出出错位置。
