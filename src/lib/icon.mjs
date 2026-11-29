// Pack icon: a horned demon rising against a burning moon, between a flame and
// a breaking wave, above cracked rock with lava in the seams. Drawn at 32x32 and
// scaled up.
import { PNG } from 'pngjs';
import { hex, mix } from './texture.mjs';

export function packIcon(scale = 8) {
  const N = 32;
  const px = Array.from({ length: N }, () => new Array(N));
  const sky = [hex('#12080a'), hex('#3a1210'), hex('#8a2c12')];
  for (let y = 0; y < N; y++) {
    const t = y / 25;
    const c = t < 0.6 ? mix(sky[0], sky[1], t / 0.6) : mix(sky[1], sky[2], (t - 0.6) / 0.4);
    for (let x = 0; x < N; x++) px[y][x] = c;
  }
  // Embers drifting up.
  for (const [x, y] of [[2, 3], [7, 1], [12, 5], [4, 9], [30, 16], [9, 13], [14, 2]]) px[y][x] = hex('#ffb35a');
  // Burning moon.
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - 24, y - 7);
    if (d < 6) px[y][x] = mix(hex('#ffe08a'), hex('#ff6a1a'), d / 6);
    else if (d < 7.5) px[y][x] = mix(px[y][x], hex('#ff6a1a'), 0.35);
  }

  const set = (x, y, c) => { if (y >= 0 && y < N && x >= 0 && x < N) px[y][x] = hex(c); };
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); };

  // Demon: wings, shoulders, head and horns in silhouette, lit red from the moon side.
  const D = '#0d0606';
  const shape = new Set();
  const part = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) shape.add(`${x},${y}`); };
  // Wings: a spar out to each side and a ragged membrane below it.
  part(2, 15, 9, 16); part(1, 14, 2, 15); part(2, 17, 9, 22); part(3, 23, 9, 24);
  part(22, 15, 29, 16); part(29, 14, 30, 15); part(22, 17, 29, 22); part(22, 23, 28, 24);
  part(8, 22, 23, 28); part(6, 25, 25, 28); // shoulders
  part(12, 13, 19, 20); part(13, 21, 18, 22); // head and jaw
  // Horns: out to the sides, then up, tips turning in.
  part(10, 13, 11, 14); part(9, 11, 10, 12); part(9, 8, 9, 10); part(10, 7, 10, 7);
  part(20, 13, 21, 14); part(21, 11, 22, 12); part(22, 8, 22, 10); part(21, 7, 21, 7);
  for (const k of shape) {
    const [x, y] = k.split(',').map(Number);
    // Rim light where the shape's edge faces the moon (up and to the right).
    const lit = !shape.has(`${x + 1},${y}`) || !shape.has(`${x},${y - 1}`);
    set(x, y, lit && x > 10 ? '#5a1410' : D);
  }
  // Wing membranes are a little lighter than the body.
  for (const k of shape) {
    const [x, y] = k.split(',').map(Number);
    if (y >= 17 && y <= 24 && (x <= 7 || x >= 24) && px[y][x][0] < 40) set(x, y, '#200a08');
  }
  // Glowing eyes, brow and fangs.
  fill(13, 16, 14, 16, '#ffd23a'); fill(17, 16, 18, 16, '#ffd23a'); set(14, 16, '#ff6a1a'); set(17, 16, '#ff6a1a');
  fill(13, 15, 18, 15, '#2a0806');
  set(14, 20, '#efe6d0'); set(17, 20, '#efe6d0');

  // A flame on the left.
  const flame = [
    [3, 26, '#e0401a'], [2, 27, '#e0401a'], [3, 27, '#ffb21c'], [4, 27, '#e0401a'],
    [1, 28, '#e0401a'], [2, 28, '#ffb21c'], [3, 28, '#fff3a0'], [4, 28, '#ffb21c'], [5, 28, '#e0401a'],
    [4, 25, '#e0401a'], [3, 25, '#e0401a'], [2, 24, '#e0401a'],
  ];
  for (const [x, y, c] of flame) set(x, y, c);
  // A breaking wave on the right.
  const wave = [
    [27, 27, '#4aa6e0'], [28, 26, '#4aa6e0'], [29, 25, '#9ad8f0'], [30, 25, '#e6f6ff'], [30, 26, '#4aa6e0'],
    [26, 28, '#1f5fa8'], [27, 28, '#4aa6e0'], [28, 28, '#4aa6e0'], [29, 28, '#1f5fa8'], [30, 28, '#1f5fa8'], [31, 27, '#1f5fa8'],
    [28, 27, '#1f5fa8'], [29, 26, '#4aa6e0'], [29, 27, '#1f5fa8'], [30, 27, '#4aa6e0'], [31, 28, '#1f5fa8'],
  ];
  for (const [x, y, c] of wave) set(x, y, c);

  // Rock with lava in the cracks.
  fill(0, 29, 31, 31, '#2e2624');
  for (const [x, y] of [[3, 30], [4, 31], [9, 29], [10, 30], [16, 31], [17, 30], [18, 30], [24, 29], [25, 30], [29, 31]]) set(x, y, '#ff7a1a');
  for (const [x, y] of [[6, 29], [13, 30], [21, 31], [27, 30]]) set(x, y, '#4a4540');

  const png = new PNG({ width: N * scale, height: N * scale });
  for (let y = 0; y < N * scale; y++) for (let x = 0; x < N * scale; x++) {
    png.data.set(px[Math.floor(y / scale)][Math.floor(x / scale)], (y * N * scale + x) * 4);
  }
  return PNG.sync.write(png);
}

/**
 * 16x16 polished blackstone bricks for the castle's marker block, so it looks like
 * the rest of the keep's floor.
 */
export function castleHeartTexture() {
  const png = new PNG({ width: 16, height: 16 });
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4), offset = row % 2 ? 4 : 0;
    const mortar = y % 4 === 3 || (x + offset) % 8 === 7;
    const n = ((x * 7 + y * 13) % 5) / 40;
    const c = mortar ? hex('#1c181c') : mix(hex('#3a3238'), hex('#4a4248'), n * 4);
    png.data.set(c, (y * 16 + x) * 4);
  }
  return PNG.sync.write(png);
}
