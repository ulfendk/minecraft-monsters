// Fire Elemental: a living blaze, white-hot at its heart and flickering out to
// red at the tips of the flames on its head and shoulders, with no legs, only a
// tail of fire. It can't burn, throws fireballs from a distance, and water hurts it.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { flame, specks } from '../lib/elements.mjs';
import { frontEyes } from '../lib/parts.mjs';

const body = giant({
  float: true, hover: 5, trail: [[13, 10, 10], [9, 9, 7], [5, 8, 4]],
  pelvisW: 14, pelvisH: 8, pelvisD: 9,
  chestW: 20, chestH: 20, chestD: 11, lean: 6,
  headW: 10, headH: 10, headD: 9, headSink: 2, headFwd: 2,
  headMarks: frontEyes(10, { gap: 4, down: 4, color: '#3a0e04', pupil: '#ffffff' }),
  armW: 8, upperH: 15, foreW: 8, foreH: 14, handW: 10, handH: 6, armSplay: 12,
});
const { headTop, headFront, chestTop, ax, shoulderY } = body.at;
// Tongues of flame rising from the head and shoulders.
const tongue = (x, y, z, h, w = 3, tilt = 0) => ({ origin: [x - w / 2, y, z - w / 2], size: [w, h, w], mat: 'tongue', rotation: [0, 0, tilt], pivot: [x, y, z] });
addCubes(body, 'head', [
  tongue(0, headTop - 1, headFront + 4, 9, 4),
  tongue(-3, headTop - 1, headFront + 3, 6, 3, 15),
  tongue(3, headTop - 1, headFront + 6, 7, 3, -15),
  tongue(0, headTop - 1, headFront + 8, 5, 3, 0),
]);
for (const side of [1, -1]) {
  addCubes(body, side > 0 ? 'arm_l' : 'arm_r', [
    tongue(side * ax, shoulderY + 1, 0, 6, 4, side * -10),
    tongue(side * (ax + 2), shoulderY + 1, 1, 4, 2, side * -25),
  ]);
}
addCubes(body, 'chest', [tongue(0, chestTop - 2, 5, 6, 6, 0)]);

export default {
  id: 'fire_elemental',
  name: 'Fire Elemental',
  size: [1.3, 3.9],
  health: 40,
  speed: 0.28,
  attack: 7,
  knockbackResistance: 0.3,
  followRange: 32,
  xp: 15,
  power: 'fireball',
  fireball: { interval: [2, 4], burst: 3, range: 16 },
  traits: { fireImmune: true, waterSensitive: true, noFall: true },
  spawn: [
    { biomes: ['desert', 'badlands'], placement: 'surface', weight: 5, group: [1, 1] },
    { biomes: ['nether_wastes'], placement: 'nether', weight: 4, group: [1, 1] },
  ],
  drop: 'living_ember',
  loot: [{ item: 'blaze_powder', min: 0, max: 3 }, { item: 'coal', min: 1, max: 3 }],
  sounds: { ambient: 'mob.blaze.breathe', hurt: 'mob.blaze.hit', death: 'mob.blaze.death', step: 'mob.blaze.breathe', pitch: [0.7, 0.8], interval: 8 },
  egg: ['#ff8a1c', '#fff3a0'],
  particle: 'flame',
  model: body,
  materials: {
    body: { base: '#ff9a1c', layers: [flame({ from: 18, to: 62 }), specks('#fff8d0', { density: 0.03 })] },
    limb: { base: '#ff9a1c', layers: [flame({ from: 14, to: 64, core: '#ffd25a' })] },
    head: { base: '#ffb21c', layers: [flame({ from: 50, to: 70, core: '#fff3a0' })] },
    hand: { base: '#ffd25a', layers: [flame({ from: 6, to: 40, core: '#fff8d0' })] },
    trail: { base: '#ff9a1c', layers: [flame({ from: 30, to: -2, core: '#ffd25a', tip: '#a8200c' })] },
    tongue: { base: '#ff9a1c', layers: [flame({ from: 46, to: 76, core: '#ffe27a', tip: '#d02a10' })] },
  },
  anims: monsterAnims(body, { swing: 18, walkLength: 1.2, runLength: 0.8, cast: true }),
};
