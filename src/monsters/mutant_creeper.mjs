// Mutant Creeper: a creeper that grew arms, claws and a hunched, cracking back
// full of glowing green gunpowder. When it gets close it hisses, swells up and
// blows – and walks away from its own blast, ready to do it again. Explosions
// can't hurt it.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { seams, specks } from '../lib/elements.mjs';
import { bone } from '../lib/parts.mjs';
import { mottle, patches } from '../lib/texture.mjs';

const GREEN = '#4caf3a';
const DARK = '#2a6a22';
const LIGHT = '#8ad86a';
const FACE = '#0e140c';

const body = giant({
  legW: 8, legGap: 4, thighH: 11, shinH: 11, footH: 4, footL: 10,
  pelvisW: 16, pelvisH: 9, pelvisD: 11,
  chestW: 24, chestH: 22, chestD: 14, lean: 22,
  headW: 12, headH: 12, headD: 12, headSink: 3, headFwd: 3,
  // The creeper face: two square eyes and a frowning mouth.
  headMarks: [
    { face: 'front', x: 2, y: 3, w: 3, h: 3, color: FACE },
    { face: 'front', x: 7, y: 3, w: 3, h: 3, color: FACE },
    { face: 'front', x: 5, y: 6, w: 2, h: 3, color: FACE },
    { face: 'front', x: 4, y: 7, w: 4, h: 3, color: FACE },
    { face: 'front', x: 4, y: 10, w: 1, h: 1, color: FACE },
    { face: 'front', x: 7, y: 10, w: 1, h: 1, color: FACE },
  ],
  armW: 7, upperH: 16, foreW: 7, foreH: 15, handW: 9, handH: 6, armSplay: 10,
  claws: { n: 3, len: 4 },
});
const { chestTop, chestD } = body.at;
// Lumps of glowing gunpowder bursting out of its back.
addCubes(body, 'chest', [
  { origin: [-9, chestTop - 8, chestD / 2 - 2], size: [7, 7, 5], mat: 'powder', rotation: [20, 0, 10] },
  { origin: [2, chestTop - 11, chestD / 2 - 2], size: [8, 8, 5], mat: 'powder', rotation: [-10, 0, -12] },
  { origin: [-4, chestTop - 19, chestD / 2 - 2], size: [7, 6, 4], mat: 'powder', rotation: [15, 0, 0] },
]);

export default {
  id: 'mutant_creeper',
  name: 'Mutant Creeper',
  size: [1.4, 3.8],
  health: 50,
  speed: 0.27,
  attack: 8,
  knockbackResistance: 0.6,
  followRange: 24,
  xp: 20,
  power: 'blast',
  blast: { trigger: 3.5, fuseTicks: 30, power: 3, cooldown: 6 },
  traits: { blastProof: true },
  spawn: [
    { biomes: ['overworld'], placement: 'surface', weight: 4, group: [1, 1] },
  ],
  drop: 'blast_core',
  loot: [{ item: 'gunpowder', min: 3, max: 8 }, { item: 'tnt', min: 0, max: 1 }],
  sounds: { ambient: 'mob.creeper.say', hurt: 'mob.creeper.say', death: 'mob.creeper.death', step: 'mob.ravager.step', pitch: [0.5, 0.6], interval: 12 },
  egg: [GREEN, FACE],
  particle: null,
  model: body,
  materials: {
    // Creeper camouflage: blotches of light and dark green.
    body: { base: GREEN, layers: [patches(DARK, { size: 3, line: 0.25 }), mottle(0.15, { scale: 2 }), seams('#d8ff9a', { warm: '#5ac83a', size: 9, width: 0.05, where: bone('chest') })] },
    limb: { base: GREEN, layers: [patches(DARK, { size: 3, line: 0.25 }), mottle(0.15, { scale: 2 }), specks(LIGHT, { density: 0.04 })] },
    head: { base: GREEN, layers: [patches(DARK, { size: 3, line: 0.3 }), mottle(0.12, { scale: 2 })] },
    hand: { base: DARK, layers: [mottle(0.15)] },
    foot: { base: DARK, layers: [mottle(0.15)] },
    claw: '#d8e8c8',
    powder: { base: '#3a3a3a', layers: [specks('#9aff6a', { density: 0.2 }), seams('#c8ff7a', { warm: '#3a8a2a', size: 3, width: 0.14 })] },
  },
  anims: monsterAnims(body, { swing: 20, walkLength: 1.2, runLength: 0.7, swell: true }),
};
