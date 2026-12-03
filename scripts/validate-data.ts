import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Country, Film } from '../src/types.ts';

const countries: Record<string, Country> = JSON.parse(readFileSync('data/countries.json', 'utf8'));
const films: Film[] = JSON.parse(readFileSync('data/films.json', 'utf8'));
const tagWiki: Record<string, string> = JSON.parse(readFileSync('data/tags.json', 'utf8'));
const worldIds = new Set<string>(JSON.parse(readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8')).objects.countries.geometries.map((g: { id?: string }) => g.id));
const errors: string[] = [];
const fail = (where: string, message: string) => errors.push(`${where}: ${message}`);

const ids = new Set<string>();
for (const film of films) {
  const where = `films.json ${film.id ?? '?'} ${film.title ?? ''}`;
  if (!/^tt\d+$/.test(film.id)) fail(where, 'id 必须是 IMDb 编号');
  if (ids.has(film.id)) fail(where, 'id 重复');
  ids.add(film.id);
  if (!film.title) fail(where, '缺少 title');
  if (!Number.isInteger(film.year)) fail(where, 'year 必须是整数');
  if (!countries[film.country]) fail(where, `countries.json 里没有国家 "${film.country}"`);
  if (!film.directors?.length) fail(where, '缺少 directors');
  if (!film.tags?.length) fail(where, '缺少 tags');
  for (const tag of film.tags ?? []) if (!tagWiki[tag]) fail(where, `data/tags.json 里没有标签 "${tag}"`);
  if (new Set(film.tags).size !== film.tags?.length) fail(where, 'tags 有重复');
  if (!film.wiki || !film.wikiLang) fail(where, '缺少 wiki / wikiLang');
  if (film.trailer !== undefined && !/^[\w-]{11}$/.test(film.trailer)) fail(where, 'trailer 不是 YouTube 视频 ID');
  if (!existsSync(`public/posters/${film.id}.jpg`)) fail(where, `缺少海报 public/posters/${film.id}.jpg`);
}

for (const [code, country] of Object.entries(countries)) {
  const where = `countries.json ${code}`;
  const mine = films.filter(film => film.country === code);
  if (!mine.length) fail(where, '没有任何电影');
  for (const id of country.iso ?? []) if (!worldIds.has(id)) fail(where, `iso "${id}" 在 world-atlas 地图里不存在`);
  if (!Array.isArray(country.iso)) fail(where, '缺少 iso（可以是空数组）');
  if (Math.abs(country.lat) > 90 || Math.abs(country.lng) > 180) fail(where, '坐标超出范围');
}

const usedTags = new Set(films.flatMap(film => film.tags ?? []));
for (const tag of Object.keys(tagWiki)) if (!usedTags.has(tag)) fail(`tags.json ${tag}`, '没有任何电影用这个标签');

for (const file of readdirSync('public/posters')) {
  if (!ids.has(file.replace(/\.jpg$/, ''))) fail(`public/posters/${file}`, '没有对应的电影');
}

if (errors.length) {
  console.error(`数据校验失败（${errors.length} 处）：\n` + errors.map(e => '  ' + e).join('\n'));
  process.exit(1);
}
console.log(`数据校验通过：${films.length} 部电影，${Object.keys(countries).length} 个国家`);
