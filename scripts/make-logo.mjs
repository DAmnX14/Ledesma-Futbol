// Genera las versiones del logo: fondo blanco exterior -> transparente (flood fill desde los bordes).
import sharp from "sharp";
const src = process.argv[2];
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const isWhite = (i) => data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 215;
const seen = new Uint8Array(w * h);
const stack = [];
for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
while (stack.length) {
  const p = stack.pop();
  if (seen[p]) continue;
  const i = p * 4;
  if (!isWhite(i)) continue;
  seen[p] = 1;
  data[i + 3] = 0;
  const x = p % w, y = (p / w) | 0;
  if (x > 0) stack.push(p - 1);
  if (x < w - 1) stack.push(p + 1);
  if (y > 0) stack.push(p - w);
  if (y < h - 1) stack.push(p + w);
}
const img = sharp(data, { raw: { width: w, height: h, channels: 4 } }).png();
const trimmed = await img.toBuffer().then((b) => sharp(b).trim().toBuffer());
await sharp(trimmed).resize(800).png().toFile("public/brand/logo.png");
await sharp(trimmed).resize(160).png().toFile("public/brand/logo-sm.png");
// favicon/íconos cuadrados con fondo negro para que se lean en cualquier pestaña
const sq = (size) => sharp(trimmed).resize(Math.round(size * 0.9), Math.round(size * 0.9), { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({ top: Math.round(size * 0.05), bottom: Math.round(size * 0.05), left: Math.round(size * 0.05), right: Math.round(size * 0.05), background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .resize(size, size).png();
await sq(512).toFile("src/app/icon.png");
await sq(180).toFile("src/app/apple-icon.png");
console.log("ok", w, h);
