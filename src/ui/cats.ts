export const CATS = [
  '/cats/szotyi1.jpg',
  '/cats/szotyi2.jpg',
  '/cats/szotyi3.jpg',
  '/cats/szotyi4.jpg',
  '/cats/szotyi5.jpg',
];

/** Shown on the match-win screen. Drop more photos into public/ and list them here. */
export const HER_PHOTOS = ['/landing.jpg'];

export const SZOTYI_WINS = '/cats/szotyiwins.jpg';

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export const randomCat = () => pick(CATS);
export const randomHerPhoto = () => pick(HER_PHOTOS);

/** Warm the browser cache so surprise/farkle cats appear instantly. */
export function preloadCats(): void {
  for (const src of [...CATS, SZOTYI_WINS, ...HER_PHOTOS]) {
    const img = new Image();
    img.src = src;
  }
}
