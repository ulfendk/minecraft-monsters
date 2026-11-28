// Texture layers for elemental bodies: stone cracks, glowing lava seams, moss,
// flickering flame, swirling water and cloud, and the scalloped edge of a bat
// wing. Same signature as the layers in texture.mjs: (color, ctx) => color,
// with an optional `where(ctx)` to limit a layer to part of the model.
import { fbm, hex, mix, shade, TRANSPARENT, worley } from './texture.mjs';

const gate = (where, fn) => (c, ctx) => (where && !where(ctx) ? c : fn(c, ctx));

/** Thin dark lines between irregular stone blocks. */
export const cracks = (color, { size = 5, width = 0.09, seed = 61, where } = {}) =>
  gate(where, (c, { p }) => {
    const { d1, d2 } = worley(p[0] / size, p[1] / size, p[2] / size, seed);
    return d2 - d1 < width ? hex(color) : c;
  });

/** Each stone block a slightly different shade. */
export const blocks = (amount = 0.12, { size = 5, seed = 61, where } = {}) =>
  gate(where, (c, { p }) => shade(c, 1 + (worley(p[0] / size, p[1] / size, p[2] / size, seed).id - 0.5) * 2 * amount));

/**
 * Glowing seams between dark crust plates: bright in the middle of a seam,
 * fading to a deep red at its edges.
 */
export const seams = (hot, { warm = '#a8300c', size = 4, width = 0.16, seed = 71, where } = {}) =>
  gate(where, (c, { p }) => {
    const { d1, d2 } = worley(p[0] / size, p[1] / size, p[2] / size, seed);
    const e = d2 - d1;
    if (e < width * 0.45) return hex(hot);
    if (e < width) return mix(hex(hot), hex(warm), (e - width * 0.45) / (width * 0.55));
    return c;
  });

/** Moss or grass on upward faces and in patches on the upper sides. */
export const moss = (color, { amount = 0.45, scale = 4, seed = 81, where } = {}) =>
  gate(where, (c, { p, face }) => {
    const n = fbm(p[0] / scale, p[1] / scale, p[2] / scale, seed);
    if (face === 'top' && n > 0.35) return shade(hex(color), 0.9 + n * 0.25);
    if (face !== 'bottom' && n > 1 - amount * 0.6) return mix(c, hex(color), 0.85);
    return c;
  });

/** A grass-block edge: the top faces and a ragged band down the sides. */
export const grassTop = (color, { depth = 2, seed = 83, where } = {}) =>
  gate(where, (c, { face, j, i, cube }) => {
    if (face === 'top') return shade(hex(color), 0.92 + fbm(i / 2, cube.origin[1], cube.origin[2] + i, seed) * 0.2);
    if (face === 'bottom') return c;
    const ragged = depth + Math.round(fbm(i / 1.5, cube.origin[0], cube.origin[2], seed) * 2) - 1;
    return j < ragged ? shade(hex(color), 0.85) : c;
  });

/** Flames: hot at the core and at the bottom, cooling to red at the tips, with flicker. */
export const flame = ({ core = '#fff3a0', mid = '#ffb21c', tip = '#e0401a', from = 0, to = 60, seed = 91, where } = {}) =>
  gate(where, (c, { p }) => {
    const n = fbm(p[0] / 3, p[1] / 5, p[2] / 3, seed);
    const t = (p[1] - from) / (to - from) + (n - 0.5) * 0.7;
    if (t < 0.35) return mix(hex(core), hex(mid), t / 0.35);
    return mix(hex(mid), hex(tip), (t - 0.35) / 0.65);
  });

/** Swirling bands (water currents, wind) that wind around the body. */
export const swirl = (color, { period = 6, width = 0.35, warp = 3, seed = 101, where } = {}) =>
  gate(where, (c, { p }) => {
    const w = (fbm(p[0] / 6, p[1] / 6, p[2] / 6, seed) - 0.5) * 2 * warp;
    const angle = Math.atan2(p[2], p[0]) / (Math.PI * 2);
    const phase = (((p[1] + angle * period * 2 + w) / period) % 1 + 1) % 1;
    return phase < width ? mix(c, hex(color), 0.8) : c;
  });

/** Soft cloudy blotches. */
export const cloud = (color, { scale = 5, threshold = 0.55, seed = 111, where } = {}) =>
  gate(where, (c, { p }) => {
    const n = fbm(p[0] / scale, p[1] / scale, p[2] / scale, seed);
    return n > threshold ? mix(c, hex(color), Math.min(1, (n - threshold) * 4)) : c;
  });

/** Speckles (grit in soil, sparks in fire). */
export const specks = (color, { density = 0.08, seed = 121, where } = {}) =>
  gate(where, (c, { p }) => {
    const { d1 } = worley(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, seed);
    return d1 < Math.sqrt(density) * 0.5 ? hex(color) : c;
  });

/** Cut the bottom edge of a flat membrane into scallops between the wing fingers. */
export const scallop = ({ count = 3, depth = 4, where } = {}) =>
  gate(where, (c, { face, i, j, fw, fh }) => {
    if (face !== 'front' && face !== 'back') return c;
    const fromBottom = fh - 1 - j;
    const k = Math.abs(Math.sin((i / fw) * Math.PI * count));
    return fromBottom < depth * k ? hex(TRANSPARENT) : c;
  });

/** Bone or claw tips: blend towards `color` along an axis. */
export const tips = (color, { axis = 1, from, to, where } = {}) =>
  gate(where, (c, { p }) => mix(c, hex(color), (p[axis] - from) / (to - from)));
