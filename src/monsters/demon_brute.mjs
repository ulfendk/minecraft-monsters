// Demon Brute: a towering horned demon from the Nether, blood red and heavily
// muscled, with ragged bat wings, cloven hooves and a spiked tail. It can't be
// burned, and when it roars every creature around it is thrown back.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant, horn } from '../lib/giant.mjs';
import { scallop, tips } from '../lib/elements.mjs';
import { bone, face, frontEyes } from '../lib/parts.mjs';
import { gradient, mottle, region, underside } from '../lib/texture.mjs';

const SKIN = '#7e1d14';
const DARK = '#4a0e0a';
const HORN = '#2b2320';

const body = giant({
  legW: 8, legGap: 4, thighH: 13, shinH: 13, footH: 4, footL: 7,
  pelvisW: 16, pelvisH: 9, pelvisD: 10,
  chestW: 24, chestH: 20, chestD: 13, lean: 14,
  headW: 10, headH: 9, headD: 9, headSink: 2, headFwd: 4,
  headMarks: [
    ...frontEyes(10, { gap: 4, down: 3, color: '#ffd23a', pupil: '#ff5a00' }),
    { face: 'front', x: 1, y: 2, w: 8, h: 1, color: '#2a0806' },
  ],
  jaw: { w: 8, h: 3, d: 7, open: 14, out: 1 },
  armW: 8, upperH: 17, foreW: 8, foreH: 15, handW: 10, handH: 6, armSplay: 8,
  shoulder: { w: 12, h: 5 },
  claws: { n: 3, len: 3 },
  tail: { w: 3, l: 18, tip: 5 },
  wings: { span: 20, h: 18 },
});
const { headTop, headFront, headW } = body.at;
addCubes(body, 'head', [
  // Great horns sweeping out and up.
  ...horn([headW / 2 - 1, headTop - 2, headFront + 4], 1, { segments: 4, size: 4, rise: 3, out: 3 }),
  ...horn([-headW / 2 + 1, headTop - 2, headFront + 4], -1, { segments: 4, size: 4, rise: 3, out: 3 }),
  // Tusks.
  { origin: [-3.5, body.at.headBottom - 2, headFront - 1], size: [1, 3, 1], mat: 'fang' },
  { origin: [2.5, body.at.headBottom - 2, headFront - 1], size: [1, 3, 1], mat: 'fang' },
]);
// A ridge of spikes down the spine, between the wings.
addCubes(body, 'chest', [0, 1, 2].map((k) => ({
  origin: [-1, body.at.chestTop - 5 - k * 6, 6], size: [2, 4, 2], mat: 'horn', rotation: [-40, 0, 0],
})));

export default {
  id: 'demon_brute',
  name: 'Demon Brute',
  size: [1.4, 3.9],
  health: 60,
  speed: 0.28,
  attack: 12,
  knockbackResistance: 0.8,
  followRange: 32,
  xp: 20,
  power: 'roar',
  roar: { radius: 6, damage: 4, strength: 1.4, lift: 0.6, cooldown: 8 },
  traits: { fireImmune: true, noFall: true },
  spawn: [
    { biomes: ['crimson_forest', 'soul_sand_valley'], placement: 'nether', weight: 4, group: [1, 1] },
  ],
  drop: 'demon_horn',
  loot: [{ item: 'leather', min: 1, max: 3 }, { item: 'gold_ingot', min: 0, max: 2 }],
  sounds: { ambient: 'mob.hoglin.ambient', hurt: 'mob.hoglin.hurt', death: 'mob.hoglin.death', step: 'mob.hoglin.step', pitch: [0.5, 0.6], interval: 10 },
  egg: [SKIN, HORN],
  particle: 'smoke',
  model: body,
  materials: {
    body: { base: SKIN, layers: [underside('#a33a24', { y: 46, soft: 6, where: bone('chest') }), gradient(DARK, { axis: 2, from: 2, to: 7 }), mottle(0.12)] },
    limb: { base: SKIN, layers: [mottle(0.12), gradient(DARK, { axis: 1, from: 12, to: 2, where: bone('shin_l', 'shin_r') })] },
    head: { base: '#8a2418', layers: [mottle(0.08)] },
    jaw: { base: '#8a2418', layers: [region('#2a0806', face('top'))] },
    hand: { base: '#5e130d', layers: [mottle(0.1)] },
    foot: HORN,
    shoulder: { base: '#5a120c', layers: [mottle(0.15)] },
    claw: '#1a1210',
    fang: '#efe6d0',
    horn: { base: HORN, layers: [tips('#d8c8a8', { from: 64, to: 76, where: bone('head') })] },
    tail: { base: SKIN, layers: [mottle(0.1)] },
    tailtip: HORN,
    wing: { base: '#4a120c', layers: [mottle(0.15, { scale: 3 }), scallop({ count: 3, depth: 5 })] },
    wingbone: '#2a0a06',
  },
  anims: monsterAnims(body, { swing: 24, walkLength: 1.2, runLength: 0.7, roar: true }),
};
