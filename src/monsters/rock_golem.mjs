// Rock Golem: a hulking pile of grey stone blocks with moss on its shoulders and
// amber eyes glowing deep in a small head. Its arms reach almost to the ground.
// Stone shrugs off half of every blow, and nothing can push it or hurt it by falling.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { blocks, cracks, moss } from '../lib/elements.mjs';
import { bone, frontEyes } from '../lib/parts.mjs';
import { mottle } from '../lib/texture.mjs';

const STONE = '#80796f';
const DARK = '#4a4540';
const MOSS = '#5d7a32';

const body = giant({
  legW: 8, legGap: 4, thighH: 12, shinH: 12, footH: 4, footL: 11,
  pelvisW: 18, pelvisH: 9, pelvisD: 11,
  chestW: 26, chestH: 22, chestD: 14, lean: 14,
  headW: 10, headH: 9, headD: 9, headSink: 4, headFwd: 5,
  headMarks: [
    ...frontEyes(10, { gap: 4, down: 4, color: '#ffb020', pupil: '#fff0a0' }),
    { face: 'front', x: 1, y: 2, w: 8, h: 1, color: DARK },
  ],
  armW: 8, upperH: 18, foreW: 9, foreH: 16, handW: 12, handH: 9, armSplay: 8,
  shoulder: { w: 13, h: 8 },
});
// Boulders on its back.
addCubes(body, 'chest', [
  { origin: [-9, body.at.chestTop - 9, 5], size: [8, 8, 4], mat: 'shoulder', rotation: [10, 0, 8] },
  { origin: [2, body.at.chestTop - 13, 5], size: [7, 9, 4], mat: 'shoulder', rotation: [-6, 0, -10] },
]);

export default {
  id: 'rock_golem',
  name: 'Rock Golem',
  size: [1.4, 3.9],
  health: 60,
  speed: 0.22,
  attack: 12,
  knockbackResistance: 1,
  followRange: 24,
  xp: 15,
  power: 'armor',
  armor: 0.5,
  traits: { noFall: true },
  spawn: [
    { biomes: ['mountains'], placement: 'surface', weight: 6, group: [1, 1] },
    { biomes: ['overworld'], placement: 'underground', weight: 4, group: [1, 1] },
  ],
  drop: 'stone_heart',
  loot: [{ item: 'cobblestone', min: 2, max: 6 }, { item: 'iron_ingot', min: 0, max: 2 }],
  sounds: { ambient: 'mob.ravager.ambient', hurt: 'mob.irongolem.hit', death: 'mob.irongolem.death', step: 'mob.irongolem.walk', pitch: [0.5, 0.6], interval: 12 },
  egg: [STONE, '#ffb020'],
  particle: null,
  model: body,
  materials: {
    body: { base: STONE, layers: [blocks(0.14), cracks(DARK), moss(MOSS, { amount: 0.25 }), mottle(0.08)] },
    limb: { base: STONE, layers: [blocks(0.14, { size: 4 }), cracks(DARK, { size: 4 }), mottle(0.08)] },
    head: { base: '#8a8378', layers: [blocks(0.1, { size: 4 }), cracks(DARK, { size: 4, where: bone('head') }), moss(MOSS, { amount: 0.1 })] },
    hand: { base: '#6e685f', layers: [blocks(0.16, { size: 3 }), cracks(DARK, { size: 3 })] },
    foot: { base: '#6e685f', layers: [blocks(0.16, { size: 3 }), cracks(DARK, { size: 3 })] },
    shoulder: { base: '#77716a', layers: [blocks(0.12, { size: 4 }), cracks(DARK, { size: 4 }), moss(MOSS, { amount: 0.7 })] },
  },
  anims: monsterAnims(body, { swing: 20, walkLength: 1.4, runLength: 0.9, slam: true }),
};
