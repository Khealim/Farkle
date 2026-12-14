export const CATS = [
  '/cats/szotyi1.jpg',
  '/cats/szotyi2.jpg',
  '/cats/szotyi3.jpg',
  '/cats/szotyi4.jpg',
  '/cats/szotyi5.jpg',
];

export function randomCat(): string {
  return CATS[Math.floor(Math.random() * CATS.length)];
}

/** Warm the browser cache so surprise/farkle cats appear instantly. */
export function preloadCats(): void {
  for (const src of CATS) {
    const img = new Image();
    img.src = src;
  }
}
