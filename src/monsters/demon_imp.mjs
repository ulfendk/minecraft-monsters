// Demon Imp: a gangly crimson demon as tall as its brutish cousin but half as
// wide, with long clawed arms, pointed ears, little horns and a whip of a tail.
// It is quick, can't be burned, and blinks from place to place.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant, horn } from '../lib/giant.mjs';
import { bone, frontEyes } from '../lib/parts.mjs';
import { gradient, mottle, stripes, underside } from '../lib/texture.mjs';

const SKIN = '#b02a1c';
const DARK = '#5e100a';

const body = giant({
  legW: 4, legGap: 4, thighH: 15, shinH: 14, footH: 3, footL: 7,
  pelvisW: 10, pelvisH: 7, pelvisD: 7,
  chestW: 14, chestH: 17, chestD: 8, lean: 18,
  headW: 9, headH: 9, headD: 8, headSink: 1, headFwd: 2,
  headMarks: [
    ...frontEyes(9, { gap: 3, down: 3, color: '#fff36a', pupil: '#111111' }),
    { face: 'front', x: 2, y: 7, w: 5, h: 1, color: '#2a0604' },
    { face: 'front', x: 2, y: 6, w: 1, h: 1, color: '#efe6d0' },
    { face: 'front', x: 6, y: 6, w: 1, h: 1, color: '#efe6d0' },
  ],
  armW: 4, upperH: 18, foreW: 4, foreH: 17, handW: 6, handH: 4, armSplay: 10,
  claws: { n: 3, len: 4 },
  tail: { w: 2, l: 22, tip: 4 },
});
const { headTop, headFront, headBottom, headW } = body.at;
addCubes(body, 'head', [
  ...horn([headW / 2 - 2, headTop - 1, headFront + 3], 1, { segments: 3, size: 2, rise: 2, out: 1 }),
  ...horn([-headW / 2 + 2, headTop - 1, headFront + 3], -1, { segments: 3, size: 2, rise: 2, out: 1 }),
  // Long pointed ears.
  { origin: [headW / 2, headBottom + 4, headFront + 4], size: [5, 2, 1], mat: 'ear', rotation: [0, 0, 25], pivot: [headW / 2, headBottom + 5, headFront + 4] },
  { origin: [-headW / 2 - 5, headBottom + 4, headFront + 4], size: [5, 2, 1], mat: 'ear', rotation: [0, 0, -25], pivot: [-headW / 2, headBottom + 5, headFront + 4] },
]);

export default {
  id: 'demon_imp',
  name: 'Demon Imp',
  size: [1.0, 3.8],
  health: 40,
  speed: 0.36,
  attack: 8,
  knockbackResistance: 0.2,
  followRange: 32,
  xp: 15,
  power: 'teleport',
  teleport: { range: 16, randomEvery: 15 },
  traits: { fireImmune: true, noFall: true },
  spawn: [
    { biomes: ['nether_wastes', 'crimson_forest', 'soul_sand_valley'], placement: 'nether', weight: 5, group: [1, 2] },
    { biomes: ['overworld'], placement: 'surface', weight: 1, group: [1, 1] },
  ],
  drop: 'imp_tail',
  loot: [{ item: 'ender_pearl', min: 0, max: 1 }, { item: 'gold_nugget', min: 1, max: 5 }],
  sounds: { ambient: 'mob.endermen.idle', hurt: 'mob.endermen.hit', death: 'mob.endermen.death', step: 'mob.hoglin.step', pitch: [0.8, 1.0], interval: 10 },
  egg: [SKIN, '#fff36a'],
  particle: 'portal',
  model: body,
  materials: {
    body: { base: SKIN, layers: [underside('#c8483a', { y: 44, soft: 5, where: bone('chest') }), stripes(DARK, { axis: 1, period: 5, width: 0.18, warp: 1.5 }), mottle(0.1)] },
    limb: { base: SKIN, layers: [gradient(DARK, { axis: 1, from: 20, to: 6, where: bone('forearm_l', 'forearm_r', 'shin_l', 'shin_r') }), mottle(0.1)] },
    head: { base: '#bc3022', layers: [mottle(0.08)] },
    hand: DARK,
    foot: '#2b1a16',
    claw: '#1a1210',
    horn: '#2b2320',
    ear: '#a02418',
    tail: { base: SKIN, layers: [mottle(0.1)] },
    tailtip: DARK,
  },
  anims: monsterAnims(body, { swing: 30, walkLength: 0.9, runLength: 0.5 }),
};
