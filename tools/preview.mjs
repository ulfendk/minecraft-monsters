// Renders every monster (rest pose from several sides, walking, attacking) into
// build/preview/<id>.png, plus build/preview/sheet.png with all of them side by
// side at the same scale.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from './build.mjs';
import { render, sheet } from './render.mjs';
import { NS } from '../src/lib/constants.mjs';

const OUT = 'build/preview';
const { monsters, models } = await build({ quiet: true });
await mkdir(OUT, { recursive: true });

for (const m of monsters) {
  const { geo, texture, animations } = models[m.id];
  const get = (n) => animations.animations[`animation.${NS}.${m.id}.${n}`];
  const views = [
    render(geo.geometry, texture, { yaw: 35 }),
    render(geo.geometry, texture, { yaw: 215 }),
    render(geo.geometry, texture, { yaw: 90, pitch: 5 }),
    render(geo.geometry, texture, { yaw: 35, anim: get('walk'), time: 0.3 }),
    render(geo.geometry, texture, { yaw: 35, anim: get('attack'), time: 0.3 }),
    render(geo.geometry, texture, { yaw: 0, pitch: 10, anim: get(m.anims.roar ? 'roar' : 'idle'), time: 0.8 }),
  ];
  await writeFile(join(OUT, `${m.id}.png`), sheet(views, { cols: 3 }));
}

// All at the same scale, standing on the ground: 3 screen pixels per model pixel.
const scale = 3;
const cell = Math.ceil(4.2 * 16 * scale * 1.15);
const side = (id) => render(models[id].geo.geometry, models[id].texture, { size: cell, scale, floor: true, yaw: 35 });
await writeFile(join(OUT, 'sheet.png'), sheet(monsters.map((m) => side(m.id)), { cols: 4, cell }));
console.log(`Wrote previews to ${OUT}/`);

// The Zombie King's castle, from outside and cut away above the ground floor.
const { castleArt } = await import('./castle-art.mjs');
await writeFile(join(OUT, 'castle.png'), castleArt({ background: '#ece2c8' }));
await writeFile(join(OUT, 'castle_inside.png'), castleArt({ background: '#ece2c8', cut: 3 }));

// The helmets, each on a plain head.
const { HELMETS } = await import('../src/helmets.mjs');
const { buildGeometry } = await import('../src/lib/model.mjs');
const { paintTexture } = await import('../src/lib/texture.mjs');
const { frontEyes } = await import('../src/lib/parts.mjs');
const heads = [];
for (const [id, h] of Object.entries(HELMETS)) {
  const spec = { bones: [{ name: 'head', pivot: [0, 24, 0], cubes: [
    { origin: [-4, 24, -4], size: [8, 8, 8], mat: 'skin', marks: frontEyes(8, { gap: 2, down: 4, color: '#3a2a8a' }) },
    ...h.model.bones[0].cubes,
  ] }] };
  const geo = buildGeometry(`geometry.preview.${id}`, spec);
  const tex = paintTexture(geo, { ...h.materials, skin: '#c8946a' });
  for (const yaw of [35, 180]) heads.push(render(geo.geometry, tex, { yaw, size: 200, scale: 9, pitch: 15 }));
}
await writeFile(join(OUT, 'helmets.png'), sheet(heads, { cols: 2, cell: 200 }));
// The hidden vault, with the foundation round it taken away.
await writeFile(join(OUT, 'castle_vault.png'), castleArt({ background: '#ece2c8', from: -6, cut: -2, skip: ['cobble', 'mossy_cobble', 'gravel', 'keep_floor', 'king_marker'] }));
