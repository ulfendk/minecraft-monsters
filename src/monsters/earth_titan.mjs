// Earth Titan: a giant of packed soil, roots and bark, with grass and flowers
// growing on its shoulders and head and green light in its eyes. When it pounds
// the ground, everything nearby is hurt and slowed.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { blocks, cracks, grassTop, moss, specks } from '../lib/elements.mjs';
import { frontEyes } from '../lib/parts.mjs';
import { mottle, stripes } from '../lib/texture.mjs';

const DIRT = '#6e4a2c';
const BARK = '#4c3722';
const GRASS = '#5e9a2e';

const body = giant({
  legW: 8, legGap: 4, thighH: 13, shinH: 12, footH: 4, footL: 10,
  pelvisW: 18, pelvisH: 9, pelvisD: 11,
  chestW: 24, chestH: 21, chestD: 13, lean: 8,
  headW: 12, headH: 10, headD: 10, headSink: 3, headFwd: 3,
  headMarks: [
    ...frontEyes(12, { gap: 4, down: 4, color: '#8cff5a', pupil: '#e8ffd0' }),
    { face: 'front', x: 2, y: 3, w: 8, h: 1, color: '#3a2716' },
    { face: 'front', x: 4, y: 7, w: 4, h: 1, color: '#2a1c10' },
  ],
  armW: 8, upperH: 16, foreW: 8, foreH: 15, handW: 11, handH: 8, armSplay: 6,
  shoulder: { w: 13, h: 7 },
});
const { chestTop, headTop, headFront } = body.at;
// Roots hanging from its chest, a sapling and flowers growing out of its shoulders and head.
addCubes(body, 'chest', [
  { origin: [-8, chestTop - 21, -7.5], size: [1, 6, 1], mat: 'root' },
  { origin: [-3, chestTop - 23, -7.5], size: [1, 8, 1], mat: 'root' },
  { origin: [5, chestTop - 22, -7.5], size: [1, 7, 1], mat: 'root' },
]);
addCubes(body, 'head', [
  { origin: [-6, headTop, headFront], size: [12, 1, 10], mat: 'grass' },
  { origin: [2, headTop + 1, headFront + 3], size: [1, 4, 1], mat: 'stem' },
  { origin: [1, headTop + 5, headFront + 2], size: [3, 3, 3], mat: 'leaves' },
  { origin: [-4, headTop + 1, headFront + 5], size: [1, 2, 1], mat: 'flower' },
]);
addCubes(body, 'arm_l', [{ origin: [body.at.ax - 1, chestTop + 2, -1], size: [2, 3, 2], mat: 'flower' }]);
addCubes(body, 'arm_r', [{ origin: [-body.at.ax - 4, chestTop + 2, 0], size: [5, 4, 5], mat: 'leaves' }]);

export default {
  id: 'earth_titan',
  name: 'Earth Titan',
  size: [1.4, 3.9],
  health: 55,
  speed: 0.24,
  attack: 9,
  knockbackResistance: 0.8,
  followRange: 24,
  xp: 15,
  power: 'slam',
  slam: { radius: 4, damage: 5, slowSeconds: 4 },
  traits: {},
  spawn: [
    { biomes: ['forest', 'plains', 'swamp'], placement: 'surface', weight: 6, group: [1, 1] },
  ],
  drop: 'earth_clod',
  loot: [{ item: 'dirt', min: 2, max: 5 }, { item: 'oak_sapling', min: 0, max: 2 }, { item: 'bone_meal', min: 0, max: 3 }],
  sounds: { ambient: 'mob.ravager.ambient', hurt: 'mob.ravager.hurt', death: 'mob.ravager.death', step: 'mob.ravager.step', pitch: [0.6, 0.7], interval: 12 },
  egg: [DIRT, GRASS],
  particle: null,
  model: body,
  materials: {
    body: { base: DIRT, layers: [mottle(0.14, { scale: 4 }), specks('#8a8378', { density: 0.05 }), cracks('#3e2a18', { size: 6, width: 0.05 }), moss(GRASS, { amount: 0.18 })] },
    limb: { base: BARK, layers: [stripes('#36261a', { axis: 0, period: 3, width: 0.3, warp: 1, warpScale: 6 }), mottle(0.1)] },
    head: { base: DIRT, layers: [mottle(0.12, { scale: 3 }), specks('#8a8378', { density: 0.04 })] },
    hand: { base: '#5a4430', layers: [blocks(0.12, { size: 3 }), cracks('#33241a', { size: 3 })] },
    foot: { base: '#5a4430', layers: [blocks(0.12, { size: 3 }), cracks('#33241a', { size: 3 })] },
    shoulder: { base: DIRT, layers: [mottle(0.12), grassTop(GRASS, { depth: 3 })] },
    grass: { base: GRASS, layers: [mottle(0.12, { scale: 2 })] },
    root: '#3a2a1c',
    stem: '#4c3722',
    leaves: { base: '#3f7a22', layers: [mottle(0.2, { scale: 1.5 })] },
    flower: '#e84a6a',
  },
  anims: monsterAnims(body, { swing: 20, walkLength: 1.4, runLength: 0.9, slam: true }),
};
