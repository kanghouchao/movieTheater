import type { Country, CountryCode, Film } from './types.ts';
import countriesJson from '../data/countries.json';
import filmsJson from '../data/films.json';
import tagsJson from '../data/tags.json';

export const countries = countriesJson as Record<CountryCode, Country>;
export const films = filmsJson as Film[];
/** 标签 → 日文维基百科条目名；键的顺序就是标签的规范顺序 */
export const tagWiki: Record<string, string> = tagsJson;

export const filmsByCountry = Map.groupBy(films, film => film.country);
