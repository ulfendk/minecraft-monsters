// Generates the behavior pack and resource pack into build/, and the Java
// edition's resources into java/src/generated/resources.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { MONSTERS } from '../src/monsters/index.mjs';
import { animationFile } from '../src/lib/anim.mjs';
import { buildEntity, buildLoot, buildSpawnRules } from '../src/lib/behavior.mjs';
import { buildAnimationControllers, buildClientEntity, buildEntitySounds, buildRenderController } from '../src/lib/client.mjs';
import { MIN_ENGINE, NS, PACK_NAME, SCRIPT_SERVER_VERSION } from '../src/lib/constants.mjs';
import { packIcon } from '../src/lib/icon.mjs';
import { buildGeometry } from '../src/lib/model.mjs';
import { paintTexture } from '../src/lib/texture.mjs';
import { buildItem, items, recipes } from '../src/items.mjs';
import { langEntries, LOCALES } from '../src/i18n.mjs';
import { buildJava } from './java.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'build');
const BP = join(OUT, 'behavior_pack');
const RP = join(OUT, 'resource_pack');

const UUID = {
  bpHeader: 'fbbbe73c-f334-4dfa-bb47-59ec243c5cfe',
  bpData: '02902b38-0ce0-45fb-94cf-7b433a816641',
  bpScript: '43b3ecf8-8a88-4f4a-b325-e421848ffe4f',
  rpHeader: 'e5dcfa3f-0c47-4db0-a8cb-60e9612ce262',
  rpResources: 'bca8bd11-afe6-4e50-a263-58c56ab2df56',
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

function manifests(version) {
  const v = version.split('.').map(Number);
  const metadata = { authors: ['Elemental Monsters contributors'], license: 'MIT' };
  const bp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Behavior)`, description: 'pack.description', uuid: UUID.bpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [
      { type: 'data', uuid: UUID.bpData, version: v },
      { type: 'script', language: 'javascript', uuid: UUID.bpScript, version: v, entry: 'scripts/main.js' },
    ],
    dependencies: [
      { uuid: UUID.rpHeader, version: v },
      { module_name: '@minecraft/server', version: SCRIPT_SERVER_VERSION },
    ],
    metadata,
  };
  const rp = {
    format_version: 2,
    header: { name: `${PACK_NAME} v${version} (Resources)`, description: 'pack.description', uuid: UUID.rpHeader, version: v, min_engine_version: MIN_ENGINE },
    modules: [{ type: 'resources', uuid: UUID.rpResources, version: v }],
    dependencies: [{ uuid: UUID.bpHeader, version: v }],
    metadata,
  };
  return { bp, rp };
}

/** Geometry, texture and animation file for each monster. */
export function buildModels(monsters = MONSTERS) {
  return Object.fromEntries(monsters.map((m) => {
    const geo = buildGeometry(`geometry.${NS}.${m.id}`, m.model);
    return [m.id, { geo, texture: paintTexture(geo, m.materials), animations: animationFile(m.id, m.anims) }];
  }));
}

/** What the Script API needs to know about each monster (scripts/data.js). */
function scriptData(monsters) {
  return Object.fromEntries(monsters.map((m) => [`${NS}:${m.id}`, {
    id: m.id,
    power: m.power,
    particle: m.particle,
    burnSeconds: m.burnSeconds,
    slam: m.slam,
    drench: m.drench,
    gust: m.gust,
    roar: m.roar,
    teleport: m.teleport,
    summon: m.summon,
    blast: m.blast,
    armor: m.armor,
    health: m.health,
  }]));
}

export async function build({ quiet = false } = {}) {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  await rm(BP, { recursive: true, force: true });
  await rm(RP, { recursive: true, force: true });

  // Hand-written files first; generated files may add to the same folders.
  await cp(join(ROOT, 'src', 'packs', 'behavior_pack'), BP, { recursive: true });
  await cp(join(ROOT, 'src', 'packs', 'resource_pack'), RP, { recursive: true });

  const { bp, rp } = manifests(pkg.version);
  await write(join(BP, 'manifest.json'), bp);
  await write(join(RP, 'manifest.json'), rp);
  const icon = packIcon();
  await write(join(BP, 'pack_icon.png'), icon);
  await write(join(RP, 'pack_icon.png'), icon);

  // The monsters
  const models = buildModels(MONSTERS);
  const sounds = {};
  for (const m of MONSTERS) {
    await write(join(BP, 'entities', `${m.id}.json`), buildEntity(m));
    await write(join(BP, 'spawn_rules', `${m.id}.json`), buildSpawnRules(m));
    await write(join(BP, 'loot_tables', 'entities', `${NS}_${m.id}.json`), buildLoot(m));

    const { geo, texture, animations } = models[m.id];
    await write(join(RP, 'models', 'entity', `${m.id}.geo.json`), geo.geometry);
    await write(join(RP, 'textures', 'entity', NS, `${m.id}.png`), texture);
    await write(join(RP, 'animations', `${m.id}.animation.json`), animations);
    await write(join(RP, 'animation_controllers', `${m.id}.animation_controllers.json`), buildAnimationControllers(m));
    await write(join(RP, 'entity', `${m.id}.entity.json`), buildClientEntity(m));
    sounds[`${NS}:${m.id}`] = buildEntitySounds(m);
  }
  await write(join(RP, 'render_controllers', 'monster.render_controllers.json'), buildRenderController());
  await write(join(RP, 'sounds.json'), { entity_sounds: { entities: sounds } });

  // Items
  const itemIds = items.map((i) => `${NS}:${i.id}`);
  await write(join(BP, 'scripts', 'data.js'), [
    '// Generated by tools/build.mjs',
    `export const ITEMS = ${JSON.stringify(itemIds)};`,
    `export const MONSTERS = ${JSON.stringify(scriptData(MONSTERS), null, 2)};`,
    '',
  ].join('\n'));
  const itemTextures = {};
  for (const item of items) {
    await write(join(BP, 'items', `${item.id}.json`), buildItem(item));
    await write(join(RP, 'textures', 'items', NS, `${item.id}.png`), item.icon);
    itemTextures[`${NS}_${item.id}`] = { textures: `textures/items/${NS}/${item.id}` };
  }
  await write(join(RP, 'textures', 'item_texture.json'), { resource_pack_name: NS, texture_name: 'atlas.items', texture_data: itemTextures });
  for (const recipe of recipes) {
    const body = Object.values(recipe)[0];
    const name = body.description.identifier.split(':')[1];
    await write(join(BP, 'recipes', `${name}.json`), { format_version: '1.12', ...recipe });
  }

  // Language
  const langs = {};
  for (const locale of LOCALES) {
    const entries = langEntries(locale, { monsters: MONSTERS, items, version: pkg.version });
    langs[locale] = entries;
    const text = entries.map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    for (const pack of [BP, RP]) await write(join(pack, 'texts', `${locale}.lang`), text);
  }
  for (const pack of [BP, RP]) await write(join(pack, 'texts', 'languages.json'), LOCALES);

  // Java edition resources
  await buildJava({ monsters: MONSTERS, models, items, recipes, langs, icon, OUT: join(ROOT, 'java', 'src', 'generated', 'resources') });

  if (!quiet) {
    const sizes = MONSTERS.map((m) => `${m.id} ${models[m.id].geo.width}x${models[m.id].geo.height}`).join(', ');
    console.log(`Built ${PACK_NAME} ${pkg.version}: ${MONSTERS.length} monsters (${sizes}); ${items.length} items; Java resources in java/src/generated/resources`);
  }
  return { monsters: MONSTERS, models, version: pkg.version };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
