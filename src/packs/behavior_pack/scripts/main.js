import { Difficulty, GameMode, ItemStack, system, world } from '@minecraft/server';
import { CASTLE, ITEMS, MONSTERS } from './data.js';

const NS = 'monsters';
const DIMENSIONS = ['overworld', 'nether', 'the_end'];
const NOT_PLAYING = [GameMode.Creative, GameMode.Spectator];

/** Ambient particles for each kind of monster (see `particle` in src/monsters/*.mjs). */
const PARTICLES = {
  lava: 'minecraft:lava_particle',
  flame: 'minecraft:basic_flame_particle',
  smoke: 'minecraft:basic_smoke_particle',
  water: 'minecraft:water_wake_particle',
  cloud: 'minecraft:white_smoke_particle',
  portal: 'minecraft:portal_reverse_particle',
};

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const flat = (v, length = 1) => {
  const d = Math.hypot(v.x, v.z) || 1;
  return { x: (v.x / d) * length, z: (v.z / d) * length };
};

/** Run fn, ignoring entities that have unloaded or died in the meantime. */
function safely(fn) {
  try {
    fn();
  } catch {
    // The chunk may have unloaded or the entity may be gone.
  }
}

/** Living creatures within `radius` of `at`, apart from monsters of this add-on. */
function victimsAround(dimension, at, radius) {
  return dimension.getEntities({ location: at, maxDistance: radius, excludeFamilies: [NS], excludeGameModes: NOT_PLAYING })
    .filter((e) => e.typeId !== 'minecraft:item' && e.typeId !== 'minecraft:xp_orb' && e.getComponent('minecraft:health'));
}

// ---------------------------------------------------------------- powers on a hit

/** The Lava Fiend sets its target on fire. */
function burn(monster, target, m) {
  target.setOnFire(m.burnSeconds, true);
}

/** The Earth Titan's blow shakes the ground: everyone close by is hurt and slowed. */
function slam(monster, target, m) {
  const { dimension, location: at } = monster;
  const { radius, damage, slowSeconds } = m.slam;
  dimension.spawnParticle('minecraft:large_explosion', { x: at.x, y: at.y + 0.2, z: at.z });
  dimension.playSound('mob.irongolem.throw', at, { pitch: 0.5, volume: 2 });
  for (const e of victimsAround(dimension, at, radius)) {
    // Explosion damage (not an attack), so this hit doesn't set off another slam.
    if (e.id !== target.id) e.applyDamage(damage, { cause: 'entityExplosion', damagingEntity: monster });
    e.addEffect('slowness', slowSeconds * 20, { amplifier: 1 });
    e.applyKnockback(flat(sub(e.location, at), 0.4), 0.35);
  }
}

/** The Water Elemental's blows leave you soaked: slow, weak and no longer burning. */
function drench(monster, target, m) {
  target.addEffect('slowness', m.drench.slowSeconds * 20, { amplifier: 1 });
  target.addEffect('weakness', m.drench.weaknessSeconds * 20, { amplifier: 0 });
  target.extinguishFire(true);
  const at = target.location;
  for (let k = 0; k < 6; k++) target.dimension.spawnParticle('minecraft:water_wake_particle', { x: at.x + Math.random() - 0.5, y: at.y + 1 + Math.random(), z: at.z + Math.random() - 0.5 });
}

/** The Air Elemental's blows hurl you high into the air. */
function gust(monster, target, m) {
  target.applyKnockback(flat(sub(target.location, monster.location), m.gust.horizontal), m.gust.vertical);
  monster.dimension.playSound('mob.breeze.whirl', target.location, { pitch: 0.7, volume: 1.5 });
}

const ON_HIT = { burn, slam, drench, gust };

/** Struck, the Demon Imp may blink away and reappear behind whoever hit it. */
function blink(imp, attacker) {
  if (Math.random() > 0.35) return;
  const look = attacker.getViewDirection();
  const back = flat(look, 2.5);
  const to = { x: attacker.location.x - back.x, y: attacker.location.y, z: attacker.location.z - back.z };
  const from = imp.location;
  if (imp.tryTeleport(to, { checkForBlocks: true, facingLocation: attacker.location })) {
    for (const at of [from, to]) {
      imp.dimension.playSound('mob.endermen.portal', at, { pitch: 0.8 });
      for (let k = 0; k < 8; k++) imp.dimension.spawnParticle(PARTICLES.portal, { x: at.x + Math.random() - 0.5, y: at.y + Math.random() * 3.5, z: at.z + Math.random() - 0.5 });
    }
  }
}

world.afterEvents.entityHurt.subscribe((event) => {
  const { hurtEntity, damageSource } = event;
  const attacker = damageSource.damagingEntity;
  safely(() => {
    // A monster's melee hit landed.
    const m = attacker && MONSTERS[attacker.typeId];
    if (m && damageSource.cause === 'entityAttack' && !damageSource.damagingProjectile && hurtEntity.isValid) {
      ON_HIT[m.power]?.(attacker, hurtEntity, m);
    }
    // A monster was hurt.
    const victim = MONSTERS[hurtEntity.typeId];
    if (victim?.power === 'teleport' && attacker?.isValid && hurtEntity.isValid) blink(hurtEntity, attacker);
  });
});

// ---------------------------------------------------------------- once a second

const lastRoar = new Map();

/** The Demon Brute rears up and roars, hurting and throwing back everyone around it. */
function roar(brute, m, now) {
  const { radius, damage, strength, cooldown } = m.roar;
  if (now - (lastRoar.get(brute.id) ?? -Infinity) < cooldown * 20) return;
  const { dimension, location: at } = brute;
  const players = dimension.getPlayers({ location: at, maxDistance: radius, excludeGameModes: NOT_PLAYING });
  if (!players.length) return;
  lastRoar.set(brute.id, now);
  brute.playAnimation('animation.monsters.demon_brute.roar');
  dimension.playSound('mob.ravager.roar', at, { pitch: 0.6, volume: 3 });
  for (let k = 0; k < 3; k++) dimension.spawnParticle('minecraft:knockback_roar_particle', { x: at.x, y: at.y + 1 + k, z: at.z });
  for (const p of players) p.onScreenDisplay.setActionBar({ translate: `${NS}.roar` });
  // Wait for the roar animation to rear up before the blast.
  system.runTimeout(() => safely(() => {
    if (!brute.isValid) return;
    for (const e of victimsAround(dimension, brute.location, radius)) {
      e.applyDamage(damage, { cause: 'entityExplosion', damagingEntity: brute });
      e.applyKnockback(flat(sub(e.location, brute.location), strength), m.roar.lift);
    }
  }), 6);
}

const lastSummon = new Map();

/** The Zombie King raises its arms and calls zombies up out of the ground around it. */
function summon(king, m, now) {
  const { radius, count, max, cooldown } = m.summon;
  if (now - (lastSummon.get(king.id) ?? -Infinity) < cooldown * 20) return;
  const { dimension, location: at } = king;
  if (!dimension.getPlayers({ location: at, maxDistance: radius, excludeGameModes: NOT_PLAYING }).length) return;
  const subjects = dimension.getEntities({ type: 'minecraft:zombie', location: at, maxDistance: radius * 2 }).length;
  const n = Math.min(count, max - subjects);
  if (n <= 0) return;
  lastSummon.set(king.id, now);
  king.playAnimation('animation.monsters.zombie_king.summon');
  dimension.playSound('mob.evocation_illager.prepare_summon', at, { pitch: 0.5, volume: 2 });
  for (let k = 0; k < n; k++) {
    const angle = (k / n) * Math.PI * 2 + Math.random();
    const to = { x: at.x + Math.cos(angle) * 2.5, y: at.y, z: at.z + Math.sin(angle) * 2.5 };
    safely(() => {
      dimension.spawnEntity('minecraft:zombie', to);
      for (let p = 0; p < 6; p++) dimension.spawnParticle('minecraft:basic_smoke_particle', { x: to.x + Math.random() - 0.5, y: to.y + Math.random(), z: to.z + Math.random() - 0.5 });
    });
  }
}

const blastReady = new Map();

/**
 * The Mutant Creeper hisses, swells up and explodes – and lives to do it again.
 * Like a creeper's, the blast breaks blocks unless mobGriefing is off.
 */
function blast(creeper, m, now) {
  const { trigger, fuseTicks, power, cooldown } = m.blast;
  if (now < (blastReady.get(creeper.id) ?? 0)) return;
  const { dimension, location: at } = creeper;
  if (!dimension.getPlayers({ location: at, maxDistance: trigger, excludeGameModes: NOT_PLAYING }).length) return;
  blastReady.set(creeper.id, now + fuseTicks + cooldown * 20);
  creeper.playAnimation('animation.monsters.mutant_creeper.swell');
  dimension.playSound('random.fuse', at, { pitch: 0.5, volume: 2 });
  system.runTimeout(() => safely(() => {
    if (!creeper.isValid) return;
    const { x, y, z } = creeper.location;
    creeper.dimension.createExplosion({ x, y: y + 1, z }, power, { breaksBlocks: world.gameRules.mobGriefing, causesFire: false, source: creeper });
  }), fuseTicks);
}

function ambience(monster, m) {
  const type = PARTICLES[m.particle];
  if (!type) return;
  const { dimension, location: at } = monster;
  for (let k = 0; k < 2; k++) {
    dimension.spawnParticle(type, { x: at.x + (Math.random() - 0.5) * 1.2, y: at.y + 0.5 + Math.random() * 3.2, z: at.z + (Math.random() - 0.5) * 1.2 });
  }
}

system.runInterval(() => {
  const now = system.currentTick;
  for (const name of DIMENSIONS) {
    let monsters;
    try {
      monsters = world.getDimension(name).getEntities({ families: [NS] });
    } catch {
      continue;
    }
    for (const monster of monsters) {
      const m = MONSTERS[monster.typeId];
      if (!m) continue;
      safely(() => ambience(monster, m));
      if (m.power === 'roar') safely(() => roar(monster, m, now));
      if (m.power === 'summon') safely(() => summon(monster, m, now));
    }
  }
  for (const map of [lastRoar, lastSummon]) for (const id of map.keys()) if (now - map.get(id) > 20 * 60) map.delete(id);
  for (const id of blastReady.keys()) if (now - blastReady.get(id) > 20 * 60) blastReady.delete(id);
}, 20);

// Mutant Creepers check for someone to blow up four times a second.
system.runInterval(() => {
  const now = system.currentTick;
  for (const name of DIMENSIONS) {
    let creepers;
    try {
      creepers = world.getDimension(name).getEntities({ type: `${NS}:mutant_creeper` });
    } catch {
      continue;
    }
    for (const creeper of creepers) safely(() => blast(creeper, MONSTERS[creeper.typeId], now));
  }
}, 5);

// ---------------------------------------------------------------- the castle

const CASTLE_HEART = `${NS}:castle_heart`;
const KEEP_FLOOR = 'minecraft:polished_blackstone_bricks';

/**
 * The marker block under the king's spot in his castle's throne room. Castles that
 * generate with the world can't bring entities with them, so the first time the
 * castle is near a player (its chunk ticks), the marker calls up the king and turns
 * into an ordinary floor block. Not on Peaceful: it waits until there are monsters.
 */
function enthroneKing(block) {
  if (block.typeId !== CASTLE_HEART || world.getDifficulty() === Difficulty.Peaceful) return;
  const { x, y, z } = block.location;
  const king = block.dimension.spawnEntity(`${NS}:zombie_king`, { x: x + 0.5, y: y + 1, z: z + 0.5 });
  king.triggerEvent(`${NS}:enthrone`);
  block.setType(KEEP_FLOOR);
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  // Ticks every second or two; random ticks are a fallback in case the regular tick
  // isn't scheduled for blocks a structure put down.
  const crown = ({ block }) => safely(() => enthroneKing(block));
  blockComponentRegistry.registerCustomComponent(CASTLE_HEART, { onTick: crown, onRandomTick: crown });
});

/**
 * Used by tools/bds-test.sh: `scriptevent monsters:castletest` puts a castle down
 * and checks a little later that the king came, the marker is gone and the
 * treasure chest and the hidden vault's chest are there.
 */
function castleTest() {
  const dim = world.getDimension('overworld');
  const corner = { x: 24, y: -64, z: 24 };
  const structure = world.structureManager.get(`${NS}:castle`);
  if (!structure) return console.log('[Elemental Monsters] castle FAIL: no castle structure');
  world.structureManager.place(structure, dim, corner);
  const marker = { x: corner.x + CASTLE.marker[0], y: corner.y + CASTLE.marker[1], z: corner.z + CASTLE.marker[2] };
  const chest = { x: corner.x + CASTLE.chest[0], y: corner.y + CASTLE.skirt + CASTLE.chest[1], z: corner.z + CASTLE.chest[2] };
  const vault = { x: corner.x + CASTLE.vaultChest[0], y: corner.y + CASTLE.skirt + CASTLE.vaultChest[1], z: corner.z + CASTLE.vaultChest[2] };
  // The marker ticks every second or two once its chunk is ticking; a slow server
  // can take a while, so check every second for up to 30 s.
  let tries = 0;
  const check = system.runInterval(() => {
    const problems = [];
    const kings = dim.getEntities({ type: `${NS}:zombie_king`, location: { x: marker.x + 0.5, y: marker.y + 1, z: marker.z + 0.5 }, maxDistance: 4 });
    if (kings.length !== 1) problems.push(`${kings.length} kings on the throne, expected 1`);
    const floor = dim.getBlock(marker)?.typeId;
    if (floor !== KEEP_FLOOR) problems.push(`the marker is ${floor}, expected ${KEEP_FLOOR}`);
    const box = dim.getBlock(chest)?.typeId;
    if (box !== 'minecraft:chest') problems.push(`no treasure chest (found ${box})`);
    const hidden = dim.getBlock(vault)?.typeId;
    if (hidden !== 'minecraft:chest') problems.push(`no chest in the hidden vault (found ${hidden})`);
    if (problems.length && ++tries < 30) return;
    system.clearRun(check);
    console.log(problems.length ? `[Elemental Monsters] castle FAIL: ${problems.join('; ')}` : `[Elemental Monsters] castle PASS: ${structure.size.x}x${structure.size.y}x${structure.size.z} after ${tries + 1} s`);
  }, 20);
}

// ---------------------------------------------------------------- self test

/**
 * Used by tools/bds-test.sh: `scriptevent monsters:selftest` checks that one of
 * every monster exists, that the custom items exist, that the Rock Golem's
 * stone takes half damage, that the fire-immune monsters don't burn and that
 * explosions don't hurt the Mutant Creeper.
 */
function selfTest() {
  const problems = [];
  const dim = world.getDimension('overworld');
  const found = {};
  for (const type of Object.keys(MONSTERS)) {
    const list = dim.getEntities({ type });
    found[type] = list.length;
    if (!list.length) problems.push(`no ${type}`);
  }
  const lost = (type, amount, cause) => {
    const e = dim.getEntities({ type })[0];
    if (!e) return null;
    const health = e.getComponent('minecraft:health');
    const before = health.currentValue;
    e.applyDamage(amount, { cause });
    return before - health.currentValue;
  };
  const rock = lost(`${NS}:rock_golem`, 4, 'magic');
  if (rock !== null && rock !== 2) problems.push(`rock golem lost ${rock} health from 4 damage, expected 2`);
  for (const type of [`${NS}:lava_fiend`, `${NS}:fire_elemental`, `${NS}:demon_brute`, `${NS}:demon_imp`]) {
    const burnt = lost(type, 4, 'fire');
    if (burnt !== null && burnt !== 0) problems.push(`${type} lost ${burnt} health to fire, expected 0`);
  }
  const creeper = lost(`${NS}:mutant_creeper`, 4, 'entityExplosion');
  if (creeper !== null && creeper !== 0) problems.push(`mutant creeper lost ${creeper} health to an explosion, expected 0`);
  const titan = lost(`${NS}:earth_titan`, 4, 'magic');
  if (titan !== null && titan !== 4) problems.push(`earth titan lost ${titan} health from 4 damage, expected 4`);
  for (const id of ITEMS) {
    try {
      new ItemStack(id, 1);
    } catch {
      problems.push(`missing item ${id}`);
    }
  }
  console.log(`[Elemental Monsters] selftest found ${Object.entries(found).map(([t, n]) => `${t.split(':')[1]}=${n}`).join(', ')}`);
  console.log(problems.length ? `[Elemental Monsters] selftest FAIL: ${problems.join('; ')}` : '[Elemental Monsters] selftest PASS');
}

system.afterEvents.scriptEventReceive.subscribe((event) => {
  if (event.id === `${NS}:selftest`) selfTest();
  if (event.id === `${NS}:castletest`) safely(castleTest);
});

world.afterEvents.worldLoad.subscribe(() => console.log('[Elemental Monsters] loaded'));
