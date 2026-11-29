// Trophies you can wear: the King's Crown, the Demon Horn (a horned circlet) and
// the Mutant Bone (a bone helm). Each is a small 3D model around the player's head,
// in Bedrock player pixels: the head is the box x -4..4, y 24..32, z -4..4, facing -z.
//
// Bedrock wears the model as an attachable bound to the player's head bone
// (tools/build.mjs); Java draws the same cubes as the item's model when it is on
// someone's head (tools/java.mjs converts them to block-model elements).
import { horn } from './lib/giant.mjs';
import { tips } from './lib/elements.mjs';
import { mottle, region } from './lib/texture.mjs';

const GOLD = '#f2c230';

/** A ring of four bars round the head, `h` high from `y`, standing `out` pixels off it. */
function ring(y, h, mat, out = 1) {
  const a = 4 + out, w = 2 * a;
  return [
    { origin: [-a, y, -a], size: [w, h, 1], mat },
    { origin: [-a, y, a - 1], size: [w, h, 1], mat },
    { origin: [-a, y, -a + 1], size: [1, h, w - 2], mat },
    { origin: [a - 1, y, -a + 1], size: [1, h, w - 2], mat },
  ];
}

const head = (cubes) => ({ bones: [{ name: 'head', pivot: [0, 24, 0], cubes }] });

export const HELMETS = {
  // A golden crown: a band with seven points and a ruby in front, sitting on top of the head.
  kings_crown: {
    armor: 2,
    model: head([
      ...ring(31, 2, 'gold'),
      // Points: tall at the corners and the middle of the front, short in between.
      ...[[-5, -5, 3], [4, -5, 3], [-1, -5, 4], [-5, 4, 3], [4, 4, 3], [-1, 4, 2], [-5, -1, 2], [4, -1, 2]]
        .map(([x, z, h]) => ({ origin: [x, 33, z], size: [x === -1 ? 2 : 1, h, 1], mat: 'gold' })),
      { origin: [-1, 31, -6], size: [2, 2, 1], mat: 'ruby' },
      { origin: [-6, 31, -1], size: [1, 2, 2], mat: 'sapphire' },
      { origin: [5, 31, -1], size: [1, 2, 2], mat: 'sapphire' },
    ]),
    materials: {
      gold: { base: GOLD, layers: [mottle(0.1, { scale: 2 })] },
      ruby: '#d0103a',
      sapphire: '#3a6ad0',
    },
  },

  // A dark circlet with a demon's horns curving out and up from the temples.
  demon_horn: {
    armor: 3,
    model: head([
      ...ring(29, 2, 'band'),
      ...horn([5.5, 29, -1], 1, { segments: 4, size: 3, rise: 2, out: 2 }),
      ...horn([-5.5, 29, -1], -1, { segments: 4, size: 3, rise: 2, out: 2 }),
    ]),
    materials: {
      band: { base: '#4a120c', layers: [mottle(0.15)] },
      horn: { base: '#3b302c', layers: [tips('#e8dcc0', { from: 32, to: 40 })] },
    },
  },

  // A helm of bone: a cap over the skull, cheek and neck guards, a brow ridge, a
  // nasal bone down the front and two short spikes on top.
  mutant_bone: {
    armor: 2,
    model: head([
      { origin: [-5, 32, -5], size: [10, 1, 10], mat: 'bone' },
      { origin: [-5, 26, -4], size: [1, 6, 9], mat: 'bone' },
      { origin: [4, 26, -4], size: [1, 6, 9], mat: 'bone' },
      { origin: [-4, 25, 4], size: [8, 7, 1], mat: 'bone' },
      { origin: [-5, 30, -5], size: [10, 2, 1], mat: 'brow' },
      { origin: [-1, 27, -6], size: [2, 4, 1], mat: 'brow' },
      { origin: [-3, 33, -1], size: [1, 3, 1], mat: 'spike' },
      { origin: [2, 33, -1], size: [1, 3, 1], mat: 'spike' },
    ]),
    materials: {
      bone: { base: '#e2dccb', layers: [mottle(0.08), region('#bfb8a4', ({ face }) => face === 'bottom')] },
      brow: { base: '#d0c9b6', layers: [mottle(0.08)] },
      spike: { base: '#d8d2c0', layers: [tips('#8a8270', { from: 33, to: 36 })] },
    },
  },
};
