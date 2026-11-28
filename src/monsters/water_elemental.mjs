// Water Elemental: a towering wave in the shape of a giant, deep blue with
// currents swirling through it and a crest of foam on its head. It rises out of
// a spout instead of legs, swims fast, never drowns, and its blows leave you
// soaked: slow and weak.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { cloud, swirl } from '../lib/elements.mjs';
import { frontEyes } from '../lib/parts.mjs';
import { gradient, mottle } from '../lib/texture.mjs';

const DEEP = '#1f5fa8';
const SHALLOW = '#4aa6e0';
const FOAM = '#e6f6ff';

const body = giant({
  float: true, hover: 2, trail: [[14, 10, 11], [10, 9, 8], [6, 8, 5]],
  pelvisW: 16, pelvisH: 8, pelvisD: 10,
  chestW: 22, chestH: 20, chestD: 12, lean: 10,
  headW: 10, headH: 10, headD: 9, headSink: 2, headFwd: 3,
  headMarks: frontEyes(10, { gap: 4, down: 4, color: '#b8f4ff', pupil: '#ffffff' }),
  armW: 8, upperH: 16, foreW: 8, foreH: 15, handW: 10, handH: 7, armSplay: 8,
  shoulder: { w: 12, h: 6 },
});
const { headTop, headFront } = body.at;
// A curling wave for a crest, breaking forward over its head.
addCubes(body, 'head', [
  { origin: [-3, headTop - 1, headFront + 7], size: [6, 5, 4], mat: 'foam' },
  { origin: [-2.5, headTop + 3, headFront + 4], size: [5, 4, 5], mat: 'foam', rotation: [-25, 0, 0] },
  { origin: [-2, headTop + 5, headFront + 1], size: [4, 3, 4], mat: 'foam', rotation: [-50, 0, 0] },
]);

export default {
  id: 'water_elemental',
  name: 'Water Elemental',
  size: [1.3, 3.8],
  health: 45,
  speed: 0.24,
  swimSpeed: 0.12,
  attack: 8,
  knockbackResistance: 0.4,
  followRange: 24,
  xp: 15,
  power: 'drench',
  drench: { slowSeconds: 5, weaknessSeconds: 5 },
  traits: { swims: true, noFall: true },
  spawn: [
    { biomes: ['ocean', 'river'], placement: 'water', weight: 4, group: [1, 1] },
  ],
  drop: 'tide_pearl',
  loot: [{ item: 'prismarine_shard', min: 0, max: 3 }, { item: 'kelp', min: 1, max: 4 }],
  sounds: { ambient: 'mob.drowned.say_water', hurt: 'mob.drowned.hurt_water', death: 'mob.drowned.death_water', step: 'mob.drowned.swim', pitch: [0.4, 0.5], interval: 10 },
  egg: [DEEP, FOAM],
  particle: 'water',
  model: body,
  materials: {
    body: { base: DEEP, layers: [swirl(SHALLOW, { period: 7 }), cloud(FOAM, { threshold: 0.72, scale: 3 }), mottle(0.08)] },
    limb: { base: DEEP, layers: [swirl(SHALLOW, { period: 5 }), mottle(0.08)] },
    head: { base: '#2a6db4', layers: [swirl(SHALLOW, { period: 5, width: 0.25 })] },
    hand: { base: SHALLOW, layers: [cloud(FOAM, { threshold: 0.6, scale: 2 })] },
    shoulder: { base: SHALLOW, layers: [cloud(FOAM, { threshold: 0.5, scale: 2 }), swirl(DEEP, { period: 4, width: 0.2 })] },
    trail: { base: DEEP, layers: [swirl(SHALLOW, { period: 4, width: 0.4 }), gradient(FOAM, { axis: 1, from: 14, to: 1 })] },
    foam: { base: FOAM, layers: [cloud(SHALLOW, { threshold: 0.6, scale: 1.5 })] },
  },
  anims: monsterAnims(body, { swing: 18, walkLength: 1.4, runLength: 0.9 }),
};
