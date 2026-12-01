import type { Country, CountryCode, Film } from './types.ts';
import countriesJson from '../data/countries.json';
import filmsJson from '../data/films.json';

export const countries = countriesJson as Record<CountryCode, Country>;
export const films = filmsJson as Film[];

export const filmsByCountry = Map.groupBy(films, film => film.country);
