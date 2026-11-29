// Isometric picture of the Zombie King's castle (src/castle.mjs), drawn block by
// block from the south-east, looking at the gate: build/preview/castle.png and the
// website's img/castle.png. With `cut`, everything above that height over the
// ground floor is left out, to look inside.
import { PNG } from 'pngjs';
import { CASTLE, castleLayout } from '../src/castle.mjs';
import { hex, mix, shade } from '../src/lib/texture.mjs';

const COLORS = {
  bricks: '#7d7a76', mossy_bricks: '#6b7a58', cracked_bricks: '#6f6c68', cobble: '#7f7f7f', mossy_cobble: '#687858',
  gravel: '#8a8480', keep_floor: '#3e363c', king_marker: '#3e363c', cracked_floor: '#2e282c', vault_chest: '#a8742c', planks: '#4a3220', bars: '#5c5f66', cobweb: '#e6e6e6',
  gold: '#f2c230', seat: '#7a2a9a', carpet: '#b01a1a', lantern: '#6ad0e0', chest: '#a8742c',
  // The king himself, four blocks tall: legs, robe, head and crown.
  k_legs: '#3a2450', k_robe: '#4a2a6a', k_head: '#5a8a4a', k_crown: '#f2c230',
};

/** A pixel mask for each visible face of a block `a` pixels wide (half the sprite). */
function faceMasks(a) {
  const inside = (pts, x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const shapes = {
    top: [[0, a / 2], [a, 0], [2 * a, a / 2], [a, a]],
    left: [[0, a / 2], [a, a], [a, 2 * a], [0, 1.5 * a]],
    right: [[a, a], [2 * a, a / 2], [2 * a, 1.5 * a], [a, 2 * a]],
  };
  const out = {};
  for (const [name, pts] of Object.entries(shapes)) {
    out[name] = [];
    for (let y = 0; y < 2 * a; y++) for (let x = 0; x < 2 * a; x++) if (inside(pts, x + 0.5, y + 0.5)) out[name].push([x, y]);
  }
  return out;
}

/** `from`/`cut`: the heights over the ground floor to draw; `skip`: kinds of block to leave out. */
export function castleArt({ a = 10, cut = Infinity, from = -1, skip = [], background = '#00000000' } = {}) {
  const { size: [sx, sy, sz], at, marker } = castleLayout();
  const ground = CASTLE.skirt;
  const blocks = new Map();
  for (let x = 0; x < sx; x++) for (let y = Math.max(0, ground + from); y < sy; y++) for (let z = 0; z < sz; z++) {
    const kind = at(x, y, z);
    if (!kind || kind === 'air' || y - ground >= cut || skip.includes(kind)) continue;
    blocks.set(`${x},${y},${z}`, kind);
  }
  if (cut > 0) ['k_legs', 'k_robe', 'k_head', 'k_crown'].forEach((k, i) => blocks.set(`${marker[0]},${marker[1] + 1 + i},${marker[2]}`, k));
  const solid = (x, y, z) => blocks.has(`${x},${y},${z}`);

  const W = (sx + sz) * a + 4, H = (sx + sz) * (a / 2) + (sy - ground + 2 - Math.min(0, from + 1)) * a + 4;
  const png = new PNG({ width: W, height: H });
  const bg = hex(background);
  for (let i = 0; i < W * H; i++) png.data.set(bg, i * 4);
  const masks = faceMasks(a);
  // Viewer to the south-east and above: draw from the far (north-west) corner forwards, bottom up.
  const order = [...blocks.entries()].map(([k, kind]) => [...k.split(',').map(Number), kind])
    .sort((p, q) => p[0] + p[2] - (q[0] + q[2]) || p[1] - q[1] || p[0] - q[0]);
  for (const [x, y, z, kind] of order) {
    const sxp = Math.round((x - z) * a + sz * a + 2 - a);
    const syp = Math.round((x + z) * (a / 2) - (y - ground) * a + (sy - ground + 1) * a);
    const base = hex(COLORS[kind] ?? '#ff00ff');
    const faces = [
      ['top', !solid(x, y + 1, z), 1.12],
      ['left', !solid(x, y, z + 1), 0.86],
      ['right', !solid(x + 1, y, z), 0.7],
    ];
    for (const [face, show, light] of faces) {
      if (!show) continue;
      for (const [px, py] of masks[face]) {
        const X = sxp + px, Y = syp + py;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        // A faint grid so the blocks read as blocks.
        const edge = face === 'top' ? false : px % a === 0 || py === 2 * a - 1;
        const c = shade(base, light * (edge ? 0.85 : 1));
        png.data.set(kind === 'cobweb' ? mix(c, hex(background === '#00000000' ? '#ece2c8' : background), 0.4) : c, (Y * W + X) * 4);
      }
    }
  }
  return PNG.sync.write(png);
}
