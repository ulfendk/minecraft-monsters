// Generates the Java edition's resources (java/src/generated/resources) from the
// same spec as the Bedrock packs. GeckoLib reads the Bedrock geometry and
// animation formats directly, so models and animations are shared as-is.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { NS } from '../src/lib/constants.mjs';
import { eggIcon } from '../src/lib/texture.mjs';
import { lootPools } from '../src/lib/behavior.mjs';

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

export async function buildJava({ monsters, models, items, recipes, langs, icon, OUT }) {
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
  // Undead monsters (Smite, healing and harming work the other way round), and
  // the ones that burn in the sun.
  const tag = (pred) => ({ replace: false, values: monsters.filter(pred).map((m) => `${NS}:${m.id}`) });
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'undead.json'), tag((m) => m.traits.undead));
  await write(join(OUT, 'data', 'minecraft', 'tags', 'entity_type', 'burn_in_daylight.json'), tag((m) => m.traits.burnsInDaylight));
  for (const recipe of recipes) {
    const [name, body] = javaRecipe(recipe);
    await write(join(D, 'recipe', `${name}.json`), body);
  }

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
