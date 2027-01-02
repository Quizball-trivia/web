/** The picture a small browser game hands over to WhatsApp, TikTok or Instagram: 1080 x 1350, drawn on a canvas. */
const W = 1080, H = 1350;
const FONT = "Poppins, system-ui, sans-serif";

export const loadPicture = (src: string): Promise<HTMLImageElement | null> => new Promise((resolve) => {
  const image = new window.Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = src;
});

export interface SharePicture {
  /** Over the big number, and the name this result gets. */
  small: string; big: string; title: string;
  /** What the game was about, in up to eight pairs. */
  facts: ReadonlyArray<{ name: string; value: string }>;
  game: string;
  /** Two colours split across the card, or a picture that fills it. */
  paint: { a: string; b: string } | { picture: HTMLImageElement | null };
  /** Draws the hero into the free middle: x and y are its centre, size its height. */
  hero: (g: CanvasRenderingContext2D, x: number, y: number, size: number) => void;
}

function fitted(g: CanvasRenderingContext2D, text: string, style: string, size: number, room: number): void {
  let now = size;
  do { g.font = `${style} ${now}px ${FONT}`; now -= 3; } while (g.measureText(text).width > room && now > 18);
}

export async function drawSharePicture(canvas: HTMLCanvasElement, card: SharePicture): Promise<void> {
  const g = canvas.getContext("2d")!;
  await Promise.all(["italic 900", "800", "600"].map((style) => document.fonts.load(`${style} 40px Poppins`))).catch(() => undefined);
  canvas.width = W; canvas.height = H;
  if ("picture" in card.paint) {
    const image = card.paint.picture;
    g.fillStyle = "#051a32"; g.fillRect(0, 0, W, H);
    if (image) { const k = Math.max(W / image.naturalWidth, H / image.naturalHeight); g.drawImage(image, (W - image.naturalWidth * k) / 2, (H - image.naturalHeight * k) / 2, image.naturalWidth * k, image.naturalHeight * k); }
  } else {
    g.fillStyle = card.paint.a; g.fillRect(0, 0, W, H);
    g.fillStyle = card.paint.b;
    g.beginPath(); g.moveTo(W, H * 0.3); g.lineTo(W, H); g.lineTo(0, H); g.lineTo(0, H * 0.72); g.closePath(); g.fill();
  }
  const dark = g.createLinearGradient(0, 0, 0, H);
  dark.addColorStop(0, "rgb(3 16 31 / 0.55)"); dark.addColorStop(0.4, "rgb(3 16 31 / 0.3)"); dark.addColorStop(0.72, "rgb(3 16 31 / 0.82)"); dark.addColorStop(1, "rgb(3 16 31 / 0.9)");
  g.fillStyle = dark; g.fillRect(0, 0, W, H);

  const rows = Math.ceil(card.facts.length / 2), rowH = 104, factsTop = H - 128 - rows * rowH;
  card.hero(g, W / 2, (366 + factsTop) / 2 + 6, factsTop - 390);

  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillStyle = "#fff"; fitted(g, card.small, "600", 40, W - 140); g.fillText(card.small, W / 2, 74);
  g.fillStyle = "#ffe500"; fitted(g, card.big, "italic 900", 190, W - 120); g.fillText(card.big, W / 2, 232);
  g.fillStyle = "#fff"; fitted(g, card.title, "italic 900", 72, W - 120); g.fillText(card.title, W / 2, 342);

  const gap = 16, cell = (W - 120 - gap) / 2;
  card.facts.forEach(({ name, value }, i) => {
    const alone = i === card.facts.length - 1 && i % 2 === 0;
    const x = alone ? (W - cell) / 2 : 60 + (i % 2) * (cell + gap), y = factsTop + Math.floor(i / 2) * rowH;
    g.fillStyle = "rgb(3 16 31 / 0.82)"; g.beginPath(); if (g.roundRect) g.roundRect(x, y, cell, rowH - gap, 20); else g.rect(x, y, cell, rowH - gap); g.fill();
    g.textAlign = "start"; g.fillStyle = "rgb(255 255 255 / 0.78)"; fitted(g, name, "600", 26, cell - 48); g.fillText(name, x + 24, y + 34);
    g.fillStyle = "#fff"; fitted(g, value, "800", 37, cell - 48); g.fillText(value, x + 24, y + 73);
  });
  g.textAlign = "center"; g.fillStyle = "#fdeec2"; fitted(g, card.game, "800", 38, W - 120); g.fillText(card.game, W / 2, H - 58);
  g.strokeStyle = "#fdeec2"; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, H - 16);
}

export async function renderSharePicture(card: SharePicture): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  await drawSharePicture(canvas, card);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}
