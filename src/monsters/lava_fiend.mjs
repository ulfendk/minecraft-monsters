// Lava Fiend: a hunched brute of black basalt, glowing orange through the cracks
// in its crust, with a molten mouth and a heavy tail. It wades through lava as if
// it were water, can't be burned, and sets everything it strikes on fire.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { blocks, seams } from '../lib/elements.mjs';
import { face, frontEyes } from '../lib/parts.mjs';
import { mottle, region } from '../lib/texture.mjs';

const CRUST = '#2e2624';
const HOT = '#ffb83a';
const WARM = '#c2410c';

const body = giant({
  legW: 8, legGap: 4, thighH: 13, shinH: 12, footH: 3, footL: 10,
  pelvisW: 16, pelvisH: 8, pelvisD: 10,
  chestW: 24, chestH: 21, chestD: 13, lean: 22,
  headW: 11, headH: 9, headD: 10, headSink: 2, headFwd: 5,
  headMarks: [
    ...frontEyes(11, { gap: 5, down: 3, color: '#fff27a', pupil: '#ffffff' }),
    { face: 'front', x: 1, y: 2, w: 9, h: 1, color: '#140f0e' },
  ],
  jaw: { w: 9, h: 3, d: 8, open: 18 },
  armW: 8, upperH: 17, foreW: 8, foreH: 15, handW: 10, handH: 6, armSplay: 10,
  shoulder: { w: 12, h: 6 },
  claws: { n: 3, len: 3 },
  tail: { w: 5, l: 16 },
});
// Jagged spines of cooled rock down its back.
addCubes(body, 'chest', [0, 1, 2, 3].map((k) => ({
  origin: [-2, body.at.chestTop - 4 - k * 5, 6], size: [4, 4, 3], mat: 'spine', rotation: [-35, 0, 0],
})));

export default {
  id: 'lava_fiend',
  name: 'Lava Fiend',
  size: [1.4, 3.9],
  health: 50,
  speed: 0.26,
  attack: 10,
  knockbackResistance: 0.6,
  followRange: 24,
  xp: 15,
  power: 'burn',
  burnSeconds: 6,
  traits: { fireImmune: true, lava: true },
  spawn: [
    { biomes: ['nether_wastes', 'basalt_deltas'], placement: 'nether', weight: 6, group: [1, 2] },
  ],
  drop: 'magma_core',
  loot: [{ item: 'magma_block', min: 0, max: 2 }, { item: 'blackstone', min: 1, max: 4 }],
  sounds: { ambient: 'mob.blaze.breathe', hurt: 'mob.blaze.hit', death: 'mob.blaze.death', step: 'mob.irongolem.walk', pitch: [0.4, 0.5], interval: 10 },
  egg: [CRUST, '#ff8a1c'],
  particle: 'lava',
  model: body,
  materials: {
    body: { base: CRUST, layers: [blocks(0.1, { size: 4 }), seams(HOT, { warm: WARM, size: 6, width: 0.07 }), mottle(0.08)] },
    limb: { base: CRUST, layers: [blocks(0.1, { size: 3 }), seams(HOT, { warm: WARM, size: 4, width: 0.06 })] },
    head: { base: '#332a28', layers: [seams(HOT, { warm: WARM, size: 3, width: 0.06 })] },
    jaw: { base: '#332a28', layers: [region('#ffdd66', face('top')), seams(HOT, { warm: WARM, size: 3, width: 0.06 })] },
    hand: { base: '#241d1c', layers: [seams(HOT, { warm: WARM, size: 3, width: 0.06 })] },
    foot: { base: '#241d1c', layers: [seams(HOT, { warm: WARM, size: 3, width: 0.06 })] },
    shoulder: { base: '#3a302d', layers: [blocks(0.12, { size: 3 }), seams(HOT, { warm: WARM, size: 3, width: 0.06 })] },
    claw: '#141010',
    tail: { base: CRUST, layers: [seams(HOT, { warm: WARM, size: 3, width: 0.08 })] },
    spine: { base: '#1c1716', layers: [seams(HOT, { warm: WARM, size: 2, width: 0.08 })] },
  },
  anims: monsterAnims(body, { swing: 24, walkLength: 1.2, runLength: 0.7 }),
};
