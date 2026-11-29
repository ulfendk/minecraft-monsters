// Monster spec -> Bedrock behavior-pack files (entity, spawn rules, loot table).
//
// Every monster is a hostile `monster` that hunts players and villagers. Its
// traits pick the movement (walk, swim, fly, wade through lava) and immunities;
// its power is partly data-driven here (armour, fireballs, arrows, teleporting)
// and partly in the Script API (scripts/main.js: burning, slams, gusts, roars,
// summoning and blasts).
import { NS } from './constants.mjs';
import { CASTLE } from '../castle.mjs';

/** Prefix vanilla items with minecraft: and our own with the namespace. */
export const itemId = (name) => (name.includes(':') ? name : `minecraft:${name}`);

const fam = (value) => ({ test: 'is_family', subject: 'other', value });

/**
 * Biome groups used in the specs -> Bedrock biome tags. `overworld` is the tag
 * vanilla monsters use for every Overworld biome where monsters may spawn.
 */
export const BEDROCK_BIOMES = {
  mountains: ['mountains', 'extreme_hills'],
  forest: ['forest'],
  plains: ['plains'],
  swamp: ['swamp'],
  ocean: ['ocean'],
  river: ['river'],
  desert: ['desert'],
  badlands: ['mesa'],
  overworld: ['monster'],
  nether_wastes: ['nether_wastes'],
  basalt_deltas: ['basalt_deltas'],
  crimson_forest: ['crimson_forest'],
  soul_sand_valley: ['soulsand_valley'],
};

function movement(m) {
  const t = m.traits;
  if (t.flies) {
    return {
      'minecraft:movement.hover': {},
      'minecraft:can_fly': {},
      'minecraft:flying_speed': { value: m.flySpeed ?? m.speed },
      'minecraft:navigation.hover': {
        can_path_over_water: true, can_sink: false, can_pass_doors: false, can_path_from_air: true,
        avoid_water: true, avoid_damage_blocks: true, avoid_sun: false,
      },
      'minecraft:behavior.random_hover': { priority: 8, xz_dist: 10, y_dist: 6, y_offset: -1, interval: 1, hover_height: [2, 6] },
    };
  }
  if (t.swims) {
    return {
      'minecraft:movement.basic': {},
      'minecraft:jump.static': {},
      'minecraft:underwater_movement': { value: m.swimSpeed ?? 0.1 },
      'minecraft:navigation.generic': { is_amphibious: true, can_path_over_water: false, can_swim: true, can_walk: true, can_breach: true, can_sink: false },
      'minecraft:behavior.random_swim': { priority: 7, speed_multiplier: 1, xz_dist: 10, y_dist: 7 },
      'minecraft:behavior.random_stroll': { priority: 8, speed_multiplier: 0.9 },
    };
  }
  return {
    'minecraft:movement.basic': {},
    'minecraft:jump.static': {},
    'minecraft:navigation.walk': {
      can_path_over_water: true, avoid_water: true, avoid_damage_blocks: !t.lava, can_open_doors: false,
      ...(t.lava ? { can_path_over_lava: true, can_walk_in_lava: true } : {}),
    },
    ...(t.lava ? { 'minecraft:lava_movement': { value: m.speed } } : {}),
    'minecraft:behavior.float': { priority: 0 },
    'minecraft:behavior.random_stroll': { priority: 8, speed_multiplier: 0.9 },
  };
}

/** Damage taken: armour, fall immunity. The first matching trigger wins. */
function damageSensor(m) {
  const triggers = [];
  if (m.traits.noFall) triggers.push({ cause: 'fall', deals_damage: 'no' });
  if (m.traits.swims) triggers.push({ cause: 'drowning', deals_damage: 'no' });
  if (m.traits.blastProof) for (const cause of ['entity_explosion', 'block_explosion']) triggers.push({ cause, deals_damage: 'no' });
  if (m.armor) triggers.push({ cause: 'all', damage_multiplier: m.armor });
  return triggers.length ? { 'minecraft:damage_sensor': { triggers } } : {};
}

function attack(m) {
  const f = m.fireball ?? m.volley;
  if (f) {
    return {
      'minecraft:shooter': { def: m.fireball ? 'minecraft:small_fireball' : 'minecraft:arrow' },
      'minecraft:behavior.ranged_attack': {
        priority: 3, burst_shots: f.burst, burst_interval: 0.3, charge_charged_trigger: 0, charge_shoot_trigger: 2,
        attack_interval_min: f.interval[0], attack_interval_max: f.interval[1], attack_radius: f.range,
      },
    };
  }
  return { 'minecraft:behavior.melee_box_attack': { priority: 3, speed_multiplier: 1.25, track_target: true } };
}

function hazards(m) {
  const conditions = [];
  if (!m.traits.fireImmune) conditions.push({ filters: { test: 'in_lava', subject: 'self' }, cause: 'lava', damage_per_tick: 4 });
  // Like the blaze: water and rain put it out.
  if (m.traits.waterSensitive) conditions.push({ filters: { test: 'in_water_or_rain', operator: '==', value: true }, cause: 'drowning', damage_per_tick: 1 });
  return conditions.length ? { 'minecraft:hurt_on_condition': { damage_conditions: conditions } } : {};
}

/**
 * A monster that lives in a castle (the Zombie King) normally despawns like any
 * other, but the one summoned on its throne (scripts/main.js) is enthroned: it
 * never despawns and keeps close to its throne room.
 */
const DESPAWN = { 'minecraft:despawn': { despawn_from_distance: {} } };

function castleGroups(m) {
  if (!m.castle) return {};
  return {
    component_groups: {
      [`${NS}:roaming`]: DESPAWN,
      [`${NS}:enthroned`]: { 'minecraft:home': { restriction_radius: CASTLE.homeRadius, restriction_type: 'random_movement' } },
    },
    events: {
      'minecraft:entity_spawned': { add: { component_groups: [`${NS}:roaming`] } },
      [`${NS}:enthrone`]: { remove: { component_groups: [`${NS}:roaming`] }, add: { component_groups: [`${NS}:enthroned`] } },
    },
  };
}

export function buildEntity(m) {
  const t = m.traits;
  return {
    format_version: '1.21.90',
    'minecraft:entity': {
      description: { identifier: `${NS}:${m.id}`, spawn_category: 'monster', is_spawnable: true, is_summonable: true },
      ...castleGroups(m),
      components: {
        'minecraft:type_family': { family: [m.id, NS, 'monster', ...(t.undead ? ['undead'] : []), 'mob'] },
        'minecraft:collision_box': { width: m.size[0], height: m.size[1] },
        'minecraft:health': { value: m.health, max: m.health },
        'minecraft:movement': { value: m.speed },
        'minecraft:attack': { damage: m.attack },
        'minecraft:knockback_resistance': { value: m.knockbackResistance ?? 0 },
        'minecraft:follow_range': { value: m.followRange ?? 16, max: m.followRange ?? 16 },
        'minecraft:experience_reward': { on_death: `query.last_hit_by_player ? ${m.xp} : 0` },
        'minecraft:loot': { table: `loot_tables/entities/${NS}_${m.id}.json` },
        'minecraft:nameable': {},
        'minecraft:physics': {},
        'minecraft:is_hidden_when_invisible': {},
        'minecraft:breathable': t.swims ? { total_supply: 15, suffocate_time: 0, breathes_water: true, breathes_air: true } : { total_supply: 15, suffocate_time: 0 },
        'minecraft:pushable': { is_pushable: true, is_pushable_by_piston: true },
        ...(m.castle ? {} : DESPAWN),
        'minecraft:conditional_bandwidth_optimization': {},
        ...(t.fireImmune ? { 'minecraft:fire_immune': {} } : {}),
        ...(t.burnsInDaylight ? { 'minecraft:burns_in_daylight': {} } : {}),
        ...(m.power === 'teleport' ? {
          'minecraft:teleport': {
            random_teleports: true, max_random_teleport_time: m.teleport.randomEvery, random_teleport_cube: [16, 8, 16],
            target_distance: m.teleport.range, target_teleport_chance: 0.1, light_teleport_chance: 0, dark_teleport_chance: 0,
          },
        } : {}),
        ...hazards(m),
        ...damageSensor(m),
        ...movement(m),
        ...attack(m),
        'minecraft:ambient_sound_interval': { event_name: 'ambient', range: 16, value: m.sounds.interval },
        'minecraft:behavior.hurt_by_target': { priority: 1, alert_same_type: true },
        'minecraft:behavior.nearest_attackable_target': {
          priority: 2,
          must_see: true,
          reselect_targets: true,
          within_radius: m.followRange ?? 16,
          entity_types: [
            { filters: { all_of: [fam('player'), { test: 'is_difficulty', operator: '!=', value: 'peaceful' }] }, max_dist: m.followRange ?? 16 },
            { filters: { any_of: [fam('villager'), fam('wandering_trader')] }, max_dist: 16 },
            { filters: fam('irongolem'), max_dist: 16 },
          ],
        },
        'minecraft:behavior.look_at_player': { priority: 9, look_distance: 12, probability: 0.02 },
        'minecraft:behavior.random_look_around': { priority: 10 },
      },
    },
  };
}

function spawnCondition(m, s) {
  const tags = s.biomes.flatMap((b) => {
    if (!BEDROCK_BIOMES[b]) throw new Error(`${m.id}: unknown biome group "${b}"`);
    return BEDROCK_BIOMES[b];
  });
  const tests = tags.map((value) => ({ test: 'has_biome_tag', operator: '==', value }));
  const dark = { 'minecraft:brightness_filter': { min: 0, max: 7, adjust_for_weather: true } };
  const where = {
    surface: { 'minecraft:spawns_on_surface': {}, ...dark },
    underground: { 'minecraft:spawns_underground': {}, ...dark, 'minecraft:height_filter': { min: -63, max: 40 } },
    nether: { 'minecraft:spawns_on_surface': {}, 'minecraft:spawns_underground': {} },
    water: { 'minecraft:spawns_underwater': {}, ...dark },
  }[s.placement];
  if (!where) throw new Error(`${m.id}: unknown placement "${s.placement}"`);
  return {
    ...where,
    'minecraft:difficulty_filter': { min: 'easy', max: 'hard' },
    'minecraft:weight': { default: s.weight },
    'minecraft:herd': { min_size: s.group[0], max_size: s.group[1] },
    'minecraft:density_limit': { surface: 2, underground: 2 },
    'minecraft:biome_filter': tests.length === 1 ? tests[0] : { any_of: tests },
  };
}

export function buildSpawnRules(m) {
  return {
    format_version: '1.8.0',
    'minecraft:spawn_rules': {
      description: { identifier: `${NS}:${m.id}`, population_control: 'monster' },
      conditions: m.spawn.map((s) => spawnCondition(m, s)),
    },
  };
}

/** The monster's own drop (always one, more with Looting) and its vanilla loot. */
export function lootPools(m) {
  return [{ item: `${NS}:${m.drop}`, min: 1, max: 1 }, ...m.loot];
}

export function buildLoot(m) {
  return {
    pools: lootPools(m).map((l) => ({
      rolls: 1,
      entries: [{
        type: 'item', name: itemId(l.item), weight: 1,
        functions: [{ function: 'set_count', count: { min: l.min, max: l.max } }, { function: 'looting_enchant', count: { min: 0, max: 1 } }],
      }],
    })),
  };
}
