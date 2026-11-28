// Air Elemental: a storm cloud with arms, pale grey and white, with winds
// winding round its body and a tail of mist where its legs should be. It flies,
// never takes fall damage, and its blows hurl you high into the air.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { cloud, swirl } from '../lib/elements.mjs';
import { frontEyes } from '../lib/parts.mjs';
import { gradient, mottle } from '../lib/texture.mjs';

const CLOUD = '#c4ccd6';
const WHITE = '#f4f8fc';
const STORM = '#7d8896';

const body = giant({
  float: true, hover: 4, trail: [[14, 9, 11], [10, 9, 8], [6, 8, 6], [3, 6, 3]],
  pelvisW: 16, pelvisH: 8, pelvisD: 10,
  chestW: 22, chestH: 19, chestD: 12, lean: 6,
  headW: 10, headH: 10, headD: 9, headSink: 2, headFwd: 2,
  headMarks: [
    ...frontEyes(10, { gap: 4, down: 4, color: '#3a4250', pupil: '#bdefff' }),
    { face: 'front', x: 3, y: 7, w: 4, h: 1, color: '#5a6472' },
  ],
  armW: 8, upperH: 15, foreW: 8, foreH: 14, handW: 10, handH: 6, armSplay: 14,
  shoulder: { w: 14, h: 8 },
});
const { headTop, headFront, chestTop } = body.at;
// Billowing puffs on the head and back.
addCubes(body, 'head', [
  { origin: [-6, headTop - 3, headFront + 3], size: [12, 5, 8], mat: 'puff', inflate: 0.5 },
  { origin: [-3, headTop + 1, headFront + 5], size: [6, 3, 6], mat: 'puff' },
]);
addCubes(body, 'chest', [
  { origin: [-9, chestTop - 10, 4], size: [18, 10, 5], mat: 'puff', inflate: 0.5 },
]);

export default {
  id: 'air_elemental',
  name: 'Air Elemental',
  size: [1.3, 3.9],
  health: 40,
  speed: 0.3,
  flySpeed: 0.35,
  attack: 7,
  knockbackResistance: 0,
  followRange: 32,
  xp: 15,
  power: 'gust',
  gust: { horizontal: 1.6, vertical: 1.0 },
  traits: { flies: true, noFall: true },
  spawn: [
    { biomes: ['mountains'], placement: 'surface', weight: 5, group: [1, 1] },
  ],
  drop: 'storm_feather',
  loot: [{ item: 'feather', min: 1, max: 4 }, { item: 'wind_charge', min: 0, max: 2 }],
  sounds: { ambient: 'mob.breeze.idle_air', hurt: 'mob.breeze.hurt', death: 'mob.breeze.death', step: 'mob.breeze.whirl', pitch: [0.5, 0.6], interval: 8 },
  egg: [CLOUD, STORM],
  particle: 'cloud',
  model: body,
  materials: {
    body: { base: CLOUD, layers: [swirl(WHITE, { period: 8, width: 0.3 }), cloud(STORM, { threshold: 0.66 }), mottle(0.06)] },
    limb: { base: CLOUD, layers: [swirl(WHITE, { period: 5, width: 0.3 }), mottle(0.06)] },
    head: { base: '#d2d9e2', layers: [cloud(WHITE, { threshold: 0.5, scale: 3 })] },
    hand: { base: WHITE, layers: [cloud(CLOUD, { threshold: 0.55, scale: 2 })] },
    shoulder: { base: WHITE, layers: [cloud(CLOUD, { threshold: 0.5, scale: 3 })] },
    puff: { base: WHITE, layers: [cloud(CLOUD, { threshold: 0.55, scale: 2.5 })] },
    trail: { base: CLOUD, layers: [swirl(WHITE, { period: 4, width: 0.45 }), gradient('#e8eef4', { axis: 1, from: 30, to: 4 })] },
  },
  anims: monsterAnims(body, { swing: 18, walkLength: 1.2, runLength: 0.8 }),
};
