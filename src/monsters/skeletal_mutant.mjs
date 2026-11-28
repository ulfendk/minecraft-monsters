// Skeletal Mutant: a skeleton grown to four blocks, with a second pair of arms
// sprouting from its ribcage, a jutting skull with red pinpoint eyes and a great
// bow of bone in one hand. It looses volleys of arrows and, like any skeleton,
// burns in the sun.
import { monsterAnims } from '../lib/anim.mjs';
import { addCubes, giant } from '../lib/giant.mjs';
import { tips } from '../lib/elements.mjs';
import { bone, face } from '../lib/parts.mjs';
import { mottle, region, stripes } from '../lib/texture.mjs';

const BONE = '#d8d2c0';
const DARK = '#8a8270';
const GAP = '#24201a';

const body = giant({
  legW: 4, legGap: 6, thighH: 16, shinH: 15, footH: 2, footL: 7,
  pelvisW: 12, pelvisH: 5, pelvisD: 6,
  chestW: 18, chestH: 20, chestD: 10, lean: 16,
  headW: 10, headH: 10, headD: 10, headSink: 0, headFwd: 4,
  headMarks: [
    // Deep eye sockets with a red light in each, a nose hole and a row of teeth.
    { face: 'front', x: 1, y: 3, w: 3, h: 3, color: GAP },
    { face: 'front', x: 6, y: 3, w: 3, h: 3, color: GAP },
    { face: 'front', x: 2, y: 4, color: '#ff2a1a' },
    { face: 'front', x: 7, y: 4, color: '#ff2a1a' },
    { face: 'front', x: 4, y: 6, w: 2, h: 2, color: GAP },
  ],
  jaw: { w: 8, h: 3, d: 8, open: 18, out: 1 },
  armW: 4, upperH: 18, foreW: 4, foreH: 17, handW: 5, handH: 4, armSplay: 10,
  claws: { n: 2, len: 3 },
});
const { chestTop, chestD, ax, shoulderY } = body.at;
// A spine down the back and a second, smaller pair of arms below the first.
addCubes(body, 'chest', [{ origin: [-1.5, chestTop - 22, chestD / 2 - 2], size: [3, 22, 3], mat: 'spine' }]);
for (const side of [1, -1]) {
  const s = side > 0 ? 'l' : 'r';
  const x = side * (ax - 2), y = shoulderY - 10;
  body.bones.push(
    { name: `arm2_${s}`, parent: 'chest', pivot: [x, y, 0], rotation: [-30, 0, side * -25], cubes: [{ origin: [x - 1.5, y - 13, -1.5], size: [3, 14, 3], mat: 'limb' }] },
    { name: `forearm2_${s}`, parent: `arm2_${s}`, pivot: [x, y - 12, 0], rotation: [-40, 0, 0], cubes: [
      { origin: [x - 1.5, y - 25, -1.5], size: [3, 13, 3], mat: 'limb' },
      { origin: [x - 2, y - 28, -2], size: [4, 3, 4], mat: 'hand' },
    ] },
  );
}
// A bow of bone held upright in the left hand, its string pulled taut.
const hand = body.bones.find((b) => b.name === 'forearm_l');
const [hx, hy] = [hand.pivot[0], hand.pivot[1] - 17 - 2];
addCubes(body, 'forearm_l', [
  { origin: [hx - 1, hy - 2, -4], size: [2, 4, 2], mat: 'grip' },
  { origin: [hx - 1, hy + 2, -3], size: [2, 10, 2], mat: 'bow' },
  { origin: [hx - 1, hy - 12, -3], size: [2, 10, 2], mat: 'bow' },
  { origin: [hx - 1, hy + 11, -1], size: [2, 6, 2], mat: 'bow' },
  { origin: [hx - 1, hy - 17, -1], size: [2, 6, 2], mat: 'bow' },
  { origin: [hx - 0.5, hy - 16, 1], size: [1, 32, 1], mat: 'string' },
]);

const anims = monsterAnims(body, { swing: 22, walkLength: 1.1, runLength: 0.7, cast: true });
// The lower arms swing opposite to the upper ones.
for (const a of Object.values(anims)) {
  for (const [from, to] of [['arm_l', 'arm2_r'], ['arm_r', 'arm2_l']]) {
    if (a.bones[from]?.rotation && !a.bones[to]) a.bones[to] = { rotation: a.bones[from].rotation };
  }
}

export default {
  id: 'skeletal_mutant',
  name: 'Skeletal Mutant',
  size: [1.2, 3.9],
  health: 45,
  speed: 0.26,
  attack: 6,
  knockbackResistance: 0.4,
  followRange: 32,
  xp: 20,
  power: 'volley',
  volley: { interval: [2, 3], burst: 3, range: 20 },
  traits: { undead: true, burnsInDaylight: true, noFall: true },
  spawn: [
    { biomes: ['overworld'], placement: 'surface', weight: 4, group: [1, 1] },
    { biomes: ['overworld'], placement: 'underground', weight: 3, group: [1, 1] },
    { biomes: ['soul_sand_valley'], placement: 'nether', weight: 4, group: [1, 1] },
  ],
  drop: 'mutant_bone',
  loot: [{ item: 'bone', min: 3, max: 8 }, { item: 'arrow', min: 4, max: 12 }],
  sounds: { ambient: 'mob.skeleton.say', hurt: 'mob.skeleton.hurt', death: 'mob.skeleton.death', step: 'mob.skeleton.step', pitch: [0.5, 0.6], interval: 8 },
  egg: [BONE, '#4a4438'],
  particle: null,
  model: body,
  materials: {
    // The chest is a ribcage: bone bars with dark gaps between them.
    body: { base: BONE, layers: [mottle(0.06), stripes(GAP, { axis: 1, period: 4, width: 0.45, warp: 0, where: ({ face: f, cube }) => cube.bone === 'chest' && f !== 'top' && f !== 'bottom' }), region(BONE, ({ face: f, i, fw, cube }) => cube.bone === 'chest' && (f === 'front' || f === 'back') && Math.abs(i - (fw - 1) / 2) < 1.5)] },
    spine: { base: DARK, layers: [stripes(GAP, { axis: 1, period: 3, width: 0.3, warp: 0 })] },
    limb: { base: BONE, layers: [mottle(0.08), stripes(DARK, { axis: 1, period: 17, width: 0.08, warp: 0 })] },
    head: { base: '#e2dccb', layers: [mottle(0.06), region('#bfb8a4', face('top'))] },
    jaw: { base: '#d0c9b6', layers: [region(GAP, face('top')), stripes(GAP, { axis: 0, period: 2, width: 0.3, warp: 0, where: face('front') })] },
    hand: { base: '#c9c2ae', layers: [mottle(0.08)] },
    foot: '#bfb8a4',
    claw: '#8a8270',
    bow: { base: '#bfb29a', layers: [tips('#6a5e4a', { axis: 1, from: 30, to: 0, where: bone('forearm_l') }), mottle(0.08)] },
    grip: '#4a3624',
    string: '#e8e8e8',
  },
  anims,
};
