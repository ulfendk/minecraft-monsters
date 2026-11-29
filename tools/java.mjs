// Generates the Java edition's resources (java/src/generated/resources) from the
// same spec as the Bedrock packs. GeckoLib reads the Bedrock geometry and
// animation formats directly, so models and animations are shared as-is.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { NS } from '../src/lib/constants.mjs';
import { eggIcon } from '../src/lib/texture.mjs';
import { lootPools } from '../src/lib/behavior.mjs';
import { CASTLE, CHEST_TABLES, castleJavaTemplate } from './structure.mjs';

const BEDROCK_TO_JAVA_SOUNDS = {
  'mob.ravager.ambient': 'entity.ravager.ambient',
  'mob.ravager.hurt': 'entity.ravager.hurt',
  'mob.ravager.death': 'entity.ravager.death',
  'mob.ravager.step': 'entity.ravager.step',
  'mob.irongolem.hit': 'entity.iron_golem.hurt',
  'mob.irongolem.death': 'entity.iron_golem.death',
  'mob.irongolem.walk': 'entity.iron_golem.step',
  'mob.blaze.breathe': 'entity.blaze.ambient',
  'mob.blaze.hit': 'entity.blaze.hurt',
  'mob.blaze.death': 'entity.blaze.death',
  'mob.drowned.say_water': 'entity.drowned.ambient_water',
  'mob.drowned.hurt_water': 'entity.drowned.hurt_water',
  'mob.drowned.death_water': 'entity.drowned.death_water',
  'mob.drowned.swim': 'entity.drowned.swim',
  'mob.breeze.idle_air': 'entity.breeze.idle_air',
  'mob.breeze.hurt': 'entity.breeze.hurt',
  'mob.breeze.death': 'entity.breeze.death',
  'mob.breeze.whirl': 'entity.breeze.whirl',
  'mob.hoglin.ambient': 'entity.hoglin.ambient',
  'mob.hoglin.hurt': 'entity.hoglin.hurt',
  'mob.hoglin.death': 'entity.hoglin.death',
  'mob.hoglin.step': 'entity.hoglin.step',
  'mob.endermen.idle': 'entity.enderman.ambient',
  'mob.endermen.hit': 'entity.enderman.hurt',
  'mob.endermen.death': 'entity.enderman.death',
  'mob.zombie.say': 'entity.zombie.ambient',
  'mob.zombie.hurt': 'entity.zombie.hurt',
  'mob.zombie.death': 'entity.zombie.death',
  'mob.zombie.step': 'entity.zombie.step',
  'mob.skeleton.say': 'entity.skeleton.ambient',
  'mob.skeleton.hurt': 'entity.skeleton.hurt',
  'mob.skeleton.death': 'entity.skeleton.death',
  'mob.skeleton.step': 'entity.skeleton.step',
  'mob.creeper.say': 'entity.creeper.hurt',
  'mob.creeper.death': 'entity.creeper.death',
};

const javaItem = (id) => (id.includes(':') ? id : `minecraft:${id}`);
const javaSound = (s) => {
  const j = BEDROCK_TO_JAVA_SOUNDS[s];
  if (!j) throw new Error(`No Java sound mapped for Bedrock sound "${s}" (tools/java.mjs)`);
  return `minecraft:${j}`;
};

async function write(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n');
}

/** One record per monster, read by the Java mod at startup (dk.ulfen.monsters.species.Species). */
function speciesRecord(m) {
  return {
    id: m.id,
    health: m.health,
    xp: m.xp,
    width: m.size[0],
    height: m.size[1],
    speed: m.speed,
    swimSpeed: m.swimSpeed ?? 0,
    flySpeed: m.flySpeed ?? 0,
    attack: m.attack,
    knockbackResistance: m.knockbackResistance ?? 0,
    followRange: m.followRange ?? 16,
    armor: m.armor ?? 1,
    power: m.power,
    traits: {
      fireImmune: !!m.traits.fireImmune, lava: !!m.traits.lava, swims: !!m.traits.swims,
      flies: !!m.traits.flies, waterSensitive: !!m.traits.waterSensitive, noFall: !!m.traits.noFall,
      undead: !!m.traits.undead, burnsInDaylight: !!m.traits.burnsInDaylight, blastProof: !!m.traits.blastProof,
    },
    burnSeconds: m.burnSeconds ?? 0,
    slam: m.slam ?? null,
    drench: m.drench ?? null,
    gust: m.gust ?? null,
    fireball: m.fireball ?? null,
    roar: m.roar ?? null,
    teleport: m.teleport ?? null,
    summon: m.summon ?? null,
    volley: m.volley ?? null,
    blast: m.blast ?? null,
    particle: m.particle ?? null,
    sounds: {
      ambient: javaSound(m.sounds.ambient), hurt: javaSound(m.sounds.hurt), death: javaSound(m.sounds.death), step: javaSound(m.sounds.step),
      pitchMin: m.sounds.pitch[0], pitchMax: m.sounds.pitch[1], interval: m.sounds.interval,
    },
    spawn: m.spawn.map((s) => ({ biomes: s.biomes, placement: s.placement, weight: s.weight, min: s.group[0], max: s.group[1] })),
    egg: m.egg,
    animations: Object.keys(m.anims),
    castle: !!m.castle,
    homeRadius: m.castle ? CASTLE.homeRadius : 0,
  };
}

function lootTable(m) {
  return {
    type: 'minecraft:entity',
    pools: lootPools(m).map((l) => ({
      rolls: 1,
      entries: [{
        type: 'minecraft:item',
        name: javaItem(l.item),
        functions: [
          { function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } },
          { function: 'minecraft:enchanted_count_increase', enchantment: 'minecraft:looting', count: { type: 'minecraft:uniform', min: 0, max: 1 } },
        ],
      }],
    })),
  };
}

/** Bedrock recipe -> Java recipe. */
function javaRecipe(recipe) {
  const [type, body] = Object.entries(recipe)[0];
  const name = body.description.identifier.split(':')[1];
  const result = { id: javaItem(body.result.item), count: body.result.count ?? 1 };
  if (type === 'minecraft:recipe_shaped') {
    return [name, {
      type: 'minecraft:crafting_shaped', category: 'equipment', pattern: body.pattern,
      key: Object.fromEntries(Object.entries(body.key).map(([k, v]) => [k, javaItem(v.item)])),
      result,
    }];
  }
  if (type === 'minecraft:recipe_shapeless') {
    return [name, { type: 'minecraft:crafting_shapeless', category: 'misc', ingredients: body.ingredients.map((i) => javaItem(i.item)), result }];
  }
  throw new Error(`Unknown recipe type ${type}`);
}

async function itemModel(A, id, parent) {
  await write(join(A, 'models', 'item', `${id}.json`), { parent, textures: { layer0: `${NS}:item/${id}` } });
  await write(join(A, 'items', `${id}.json`), { model: { type: 'minecraft:model', model: `${NS}:item/${id}` } });
}

/**
 * The Zombie King's castle as a jigsaw structure of one piece: the template (with
 * the king and his treasure chest in it), where it may generate, and how often.
 */
async function buildCastle(D) {
  await write(join(D, 'structure', 'castle.nbt'), castleJavaTemplate());
  await write(join(D, 'worldgen', 'template_pool', 'castle.json'), {
    elements: [{
      weight: 1,
      element: { element_type: 'minecraft:single_pool_element', location: `${NS}:castle`, processors: { processors: [] }, projection: 'rigid' },
    }],
    fallback: 'minecraft:empty',
  });
  await write(join(D, 'worldgen', 'structure', 'castle.json'), {
    type: 'minecraft:jigsaw',
    biomes: `#${NS}:has_structure/castle`,
    step: 'surface_structures',
    spawn_overrides: {},
    terrain_adaptation: 'beard_thin',
    start_pool: `${NS}:castle`,
    size: 1,
    // The template has a foundation under the ground floor.
    start_height: { absolute: -CASTLE.skirt },
    project_start_to_heightmap: 'WORLD_SURFACE_WG',
    max_distance_from_center: 80,
    use_expansion_hack: false,
  });
  await write(join(D, 'worldgen', 'structure_set', 'castles.json'), {
    structures: [{ structure: `${NS}:castle`, weight: 1 }],
    placement: {
      type: 'minecraft:random_spread', spacing: CASTLE.javaSpacing, separation: CASTLE.javaSeparation, salt: 572918341,
      exclusion_zone: { other_set: 'minecraft:villages', chunk_count: 6 },
    },
  });
  await write(join(D, 'tags', 'worldgen', 'biome', 'has_structure', 'castle.json'), {
    values: ['#minecraft:is_forest', '#minecraft:is_taiga', 'minecraft:plains', 'minecraft:sunflower_plains', 'minecraft:meadow', 'minecraft:savanna', 'minecraft:desert', 'minecraft:snowy_plains'],
  });
  for (const [name, t] of Object.entries(CHEST_TABLES)) await write(join(D, 'loot_table', 'chests', `${name}.json`), {
    type: 'minecraft:chest',
    pools: [{
      rolls: { type: 'minecraft:uniform', min: t.rolls[0], max: t.rolls[1] },
      entries: t.entries.map((l) => ({
        type: 'minecraft:item', name: javaItem(l.item), weight: l.weight,
        functions: [{ function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: l.min, max: l.max } }],
      })),
    }],
  });
}

/**
 * A helmet's worn model as a Java block model: the same cubes as the Bedrock
 * attachable, moved into item-model space. On a head, an item model is drawn 10/16
 * of a block across with its centre on the head's centre, so one player pixel is
 * 1.6 model units and the head's centre (0, 28, 0) is (8, 8, 8).
 */
function wornModel(id, { geo }) {
  const k = 1.6, r = (n) => Math.round(n * 1000) / 1000;
  const to = ([x, y, z]) => [r(8 + x * k), r(8 + (y - 28) * k), r(8 + z * k)];
  const uv = (u, v, w, h) => [u, v, u + w, v + h].map((n, i) => r((n * 16) / (i % 2 ? geo.height : geo.width)));
  const elements = geo.layout.map((c) => {
    const [w, h, d] = c.size, [u, v] = c.uv;
    const face = (rect) => ({ uv: uv(...rect), texture: '#0' });
    return {
      from: to(c.origin), to: to(c.origin.map((o, i) => o + c.size[i])),
      faces: {
        west: face([u, v + d, d, h]), north: face([u + d, v + d, w, h]), east: face([u + d + w, v + d, d, h]),
        south: face([u + 2 * d + w, v + d, w, h]), up: face([u + d, v, w, d]), down: face([u + d + w, v, w, d]),
      },
    };
  });
  return { textures: { 0: `${NS}:item/${id}_worn`, particle: `${NS}:item/${id}` }, elements };
}

export async function buildJava({ monsters, models, items, helmets, recipes, langs, icon, OUT }) {
  await rm(OUT, { recursive: true, force: true });
  const A = join(OUT, 'assets', NS);
  const D = join(OUT, 'data', NS);

  for (const [k, m] of monsters.entries()) {
    const { geo, texture, animations } = models[m.id];
    await write(join(A, 'geckolib', 'models', 'entity', `${m.id}.geo.json`), geo.geometry);
    await write(join(A, 'geckolib', 'animations', 'entity', `${m.id}.animation.json`), animations);
    await write(join(A, 'textures', 'entity', `${m.id}.png`), texture);
    await write(join(A, 'textures', 'item', `${m.id}_spawn_egg.png`), eggIcon(m.egg[0], m.egg[1], k + 3));
    await itemModel(A, `${m.id}_spawn_egg`, 'minecraft:item/generated');
    await write(join(D, 'loot_table', 'entities', `${m.id}.json`), lootTable(m));
  }
  for (const item of items) {
    await write(join(A, 'textures', 'item', `${item.id}.png`), item.icon);
    await itemModel(A, item.id, item.handheld ? 'minecraft:item/handheld' : 'minecraft:item/generated');
  }

  await write(join(D, 'species.json'), monsters.map(speciesRecord));
  await write(join(D, 'items.json'), items.map((i) => i.id));
  // Helmets: worn as their 3D model (drawn on the head because they have no armour
  // texture), shown flat everywhere else.
  await write(join(D, 'helmets.json'), Object.fromEntries(items.filter((i) => i.helmet).map((i) => [i.id, i.helmet.armor])));
  for (const [id, h] of Object.entries(helmets)) {
    await write(join(A, 'textures', 'item', `${id}_worn.png`), h.texture);
    await write(join(A, 'models', 'item', `${id}_worn.json`), wornModel(id, h));
    await write(join(A, 'items', `${id}.json`), {
      model: {
        type: 'minecraft:select', property: 'minecraft:display_context',
        cases: [{ when: 'head', model: { type: 'minecraft:model', model: `${NS}:item/${id}_worn` } }],
        fallback: { type: 'minecraft:model', model: `${NS}:item/${id}` },
      },
    });
  }
  // Undead monsters (Smite, healing and harming work the other way round), and
  // the ones that burn in the sun.
  const tag = (pred) => ({ replace: false, values: monsters.filter(pred).map((m) => `${NS}:${m.id}`) });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'undead.json'), tag((m) => m.traits.undead));
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'burn_in_daylight.json'), tag((m) => m.traits.burnsInDaylight));
  for (const recipe of recipes) {
    const [name, body] = javaRecipe(recipe);
    await write(join(D, 'recipe', `${name}.json`), body);
  }

  await buildCastle(D);

  // Language files: Bedrock keys -> Java keys.
  for (const [locale, entries] of Object.entries(langs)) {
    const out = {};
    for (const [k, v] of entries) {
      let m;
      if ((m = k.match(new RegExp(`^entity\\.${NS}:(.+)\\.name$`)))) out[`entity.${NS}.${m[1]}`] = v;
      else if ((m = k.match(new RegExp(`^item\\.spawn_egg\\.entity\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}_spawn_egg`] = v;
      else if ((m = k.match(new RegExp(`^item\\.${NS}:(.+)\\.name$`)))) out[`item.${NS}.${m[1]}`] = v;
      else if (k.startsWith(`${NS}.`) || k.startsWith('itemGroup.')) out[k] = v;
    }
    await write(join(A, 'lang', `${locale.toLowerCase()}.json`), out);
  }

  await write(join(A, 'icon.png'), icon);
}
