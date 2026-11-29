// Zombie King: a towering, rotting zombie in a tattered purple robe with a red
// cape, a golden crown and its arms held out in front of it like every zombie.
// It is undead, and when it finds a player it calls its subjects up out of the
// ground to fight for it. The crown keeps the sun off it.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { bone, face, frontEyes } from '../lib/parts.mjs';
import { gradient, mottle, region, spots, stripes } from '../lib/texture.mjs';

const SKIN = '#5a8a4a';
const ROT = '#3c6232';
const ROBE = '#4a2a6a';
const GOLD = '#f2c230';

const body = giant({
  legW: 8, legGap: 2, thighH: 13, shinH: 12, footH: 3, footL: 9,
  pelvisW: 18, pelvisH: 9, pelvisD: 10,
  chestW: 22, chestH: 20, chestD: 12, lean: 8,
  headW: 12, headH: 12, headD: 11, headSink: 2, headFwd: 2,
  headMarks: [
    ...frontEyes(12, { gap: 4, down: 5, color: '#1a1410', pupil: '#ff3a2a' }),
    { face: 'front', x: 3, y: 9, w: 6, h: 1, color: '#22301c' },
    { face: 'front', x: 2, y: 4, w: 3, h: 1, color: ROT },
    { face: 'front', x: 7, y: 4, w: 3, h: 1, color: ROT },
  ],
  armW: 7, upperH: 17, foreW: 7, foreH: 15, handW: 8, handH: 5, armSplay: 4,
});
// Zombie arms: held straight out in front.
for (const s of ['arm_l', 'arm_r']) body.bones.find((b) => b.name === s).rotation[0] -= 75;
for (const s of ['forearm_l', 'forearm_r']) body.bones.find((b) => b.name === s).rotation[0] = -5;

const { headTop, headFront, headW, headD, chestTop, chestD } = body.at;
// A golden crown: a band round the head with five points and a ruby in front.
const band = { origin: [-headW / 2 - 0.5, headTop - 1, headFront - 0.5], size: [headW + 1, 3, headD + 1], mat: 'crown' };
const points = [-5, -2.5, 0, 2.5, 5].map((x, k) => ({
  origin: [x - 1, headTop + 2, headFront - 0.5], size: [2, k % 2 ? 2 : 4, 1], mat: 'crown',
}));
const backPoints = [-5, 0, 5].map((x) => ({ origin: [x - 1, headTop + 2, headFront + headD - 0.5], size: [2, 3, 1], mat: 'crown' }));
const sidePoints = [-1, 1].flatMap((side) => [2, 7].map((z) => ({
  origin: [side * (headW / 2) - 0.5, headTop + 2, headFront + z], size: [1, 3, 2], mat: 'crown',
})));
addCubes(body, 'head', [band, ...points, ...backPoints, ...sidePoints,
  { origin: [-1, headTop, headFront - 1], size: [2, 2, 1], mat: 'ruby' },
]);
// A robe skirt over the hips and a cape down the back.
addCubes(body, 'body', [{ origin: [-10, body.at.hipY - 12, -6], size: [20, 12, 12], mat: 'robe' }]);
addCubes(body, 'chest', [
  { origin: [-11, chestTop - 4, -chestD / 2 - 1], size: [22, 4, chestD + 2], mat: 'collar' },
  { origin: [-10, chestTop - 34, chestD / 2], size: [20, 32, 1], mat: 'cape', rotation: [-2, 0, 0], pivot: [0, chestTop - 2, chestD / 2] },
]);

export default {
  id: 'zombie_king',
  name: 'Zombie King',
  size: [1.4, 3.9],
  health: 70,
  speed: 0.23,
  attack: 10,
  knockbackResistance: 0.6,
  followRange: 32,
  xp: 25,
  power: 'summon',
  // Lives in a castle (src/castle.mjs) as well as roaming the Overworld at night.
  castle: true,
  summon: { radius: 12, count: 3, max: 6, cooldown: 15 },
  traits: { undead: true },
  spawn: [
    { biomes: ['overworld'], placement: 'surface', weight: 3, group: [1, 1] },
  ],
  drop: 'kings_crown',
  loot: [{ item: 'rotten_flesh', min: 2, max: 6 }, { item: 'gold_nugget', min: 2, max: 8 }, { item: 'emerald', min: 0, max: 1 }],
  sounds: { ambient: 'mob.zombie.say', hurt: 'mob.zombie.hurt', death: 'mob.zombie.death', step: 'mob.zombie.step', pitch: [0.5, 0.6], interval: 8 },
  egg: [SKIN, GOLD],
  particle: null,
  model: body,
  materials: {
    body: { base: ROBE, layers: [stripes(GOLD, { axis: 1, period: 40, width: 0.06, warp: 0 }), mottle(0.12), gradient('#2a1640', { axis: 1, from: 30, to: 14 })] },
    robe: { base: ROBE, layers: [mottle(0.12), region(GOLD, ({ face: f, j, fh }) => f !== 'top' && f !== 'bottom' && j >= fh - 2), gradient('#2a1640', { axis: 1, from: 30, to: 18 })] },
    collar: { base: '#e8e2d4', layers: [spots('#1a1410', { size: 2, radius: 0.18 })] },
    cape: { base: '#9a1a1a', layers: [mottle(0.15, { scale: 3 }), region('#6a0e0e', face('back')), region(GOLD, ({ face: f, i, fw }) => (f === 'front' || f === 'back') && (i === 0 || i === fw - 1))] },
    limb: { base: SKIN, layers: [mottle(0.18, { scale: 3 }), spots(ROT, { size: 4, radius: 0.22 }), region(ROBE, bone('leg_l', 'leg_r', 'shin_l', 'shin_r'))] },
    head: { base: SKIN, layers: [mottle(0.14, { scale: 3 }), spots(ROT, { size: 4, radius: 0.2, where: face('left', 'right', 'back') })] },
    hand: { base: '#4e7a40', layers: [mottle(0.15)] },
    foot: '#3a2a20',
    crown: { base: GOLD, layers: [mottle(0.1, { scale: 2 })] },
    ruby: '#d0103a',
  },
  anims: monsterAnims(body, { swing: 16, walkLength: 1.4, runLength: 0.9, summon: true }),
};
