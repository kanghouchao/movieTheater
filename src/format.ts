import type { Film } from './types.ts';

export const esc = (text: string) => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const filmPath = (film: Film) => `/country/${film.country}/${film.id}`;
