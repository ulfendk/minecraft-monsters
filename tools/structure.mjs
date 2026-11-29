// Structure files for the Zombie King's castle (src/castle.mjs):
// - Bedrock: a .mcstructure (little-endian NBT), placed by a world-generation feature.
//   Features don't place entities, so a marker block under the king's spot summons
//   him when the castle is first near a player (scripts/main.js).
// - Java: a structure template .nbt (gzipped big-endian NBT) with the king in it,
//   placed by a jigsaw structure.
// The NBT writer is the same as minecraft-lavagun's tools/mcstructure.mjs, with
// both byte orders and the extra tag types a Java template needs.
import { gzipSync } from 'node:zlib';

import { NS } from '../src/lib/constants.mjs';
import { CASTLE, castleLayout } from '../src/castle.mjs';

const TAG = { end: 0, byte: 1, int: 3, double: 6, string: 8, list: 9, compound: 10 };
/** The block version the Bedrock palette is written for (1.21.60); newer games update it. */
const BLOCK_VERSION = 18168865;
/** Java world version (data version) of Minecraft 26.3. */
const JAVA_DATA_VERSION = 5023;

// Typed values are marked with a symbol, so a compound may have a key called "type"
// (a Java chest's block properties do).
const KIND = Symbol('nbt type');
export const byte = (value) => ({ [KIND]: TAG.byte, value });
export const double = (value) => ({ [KIND]: TAG.double, value });
export const list = (type, items) => ({ [KIND]: TAG.list, itemType: TAG[type], items });

function typeOf(value) {
  if (typeof value === 'number') return TAG.int;
  if (typeof value === 'string') return TAG.string;
  if (value[KIND] !== undefined) return value[KIND];
  return TAG.compound;
}

class Writer {
  parts = [];
  constructor(little) {
    this.little = little;
  }
  u8(n) {
    this.parts.push(Buffer.from([n & 0xff]));
  }
  i32(n) {
    const b = Buffer.alloc(4);
    this.little ? b.writeInt32LE(n) : b.writeInt32BE(n);
    this.parts.push(b);
  }
  f64(n) {
    const b = Buffer.alloc(8);
    this.little ? b.writeDoubleLE(n) : b.writeDoubleBE(n);
    this.parts.push(b);
  }
  str(s) {
    const data = Buffer.from(s, 'utf8');
    const len = Buffer.alloc(2);
    this.little ? len.writeUInt16LE(data.length) : len.writeUInt16BE(data.length);
    this.parts.push(len, data);
  }
  payload(type, value) {
    if (type === TAG.byte) this.u8(value.value);
    else if (type === TAG.int) this.i32(value);
    else if (type === TAG.double) this.f64(value.value);
    else if (type === TAG.string) this.str(value);
    else if (type === TAG.list) {
      this.u8(value.items.length ? value.itemType : TAG.end);
      this.i32(value.items.length);
      for (const item of value.items) this.payload(value.itemType, item);
    } else {
      for (const [name, v] of Object.entries(value)) {
        this.u8(typeOf(v));
        this.str(name);
        this.payload(typeOf(v), v);
      }
      this.u8(TAG.end);
    }
  }
}

/** An NBT file: an unnamed root compound. Bedrock is little-endian, Java big-endian. */
export function writeNbt(root, { little = true } = {}) {
  const w = new Writer(little);
  w.u8(TAG.compound);
  w.str('');
  w.payload(TAG.compound, root);
  return Buffer.concat(w.parts);
}

/** Reads back what writeNbt writes (for the validator). */
export function readNbt(buf, { little = true } = {}) {
  let at = 0;
  const u8 = () => buf[at++];
  const i32 = () => ((at += 4), little ? buf.readInt32LE(at - 4) : buf.readInt32BE(at - 4));
  const f64 = () => ((at += 8), little ? buf.readDoubleLE(at - 8) : buf.readDoubleBE(at - 8));
  const str = () => {
    const n = little ? buf.readUInt16LE(at) : buf.readUInt16BE(at);
    at += 2 + n;
    return buf.toString('utf8', at - n, at);
  };
  const payload = (type) => {
    if (type === TAG.byte) return u8();
    if (type === TAG.int) return i32();
    if (type === TAG.double) return f64();
    if (type === TAG.string) return str();
    if (type === TAG.list) {
      const t = u8(), n = i32();
      return Array.from({ length: n }, () => payload(t));
    }
    const out = {};
    for (let t = u8(); t !== TAG.end; t = u8()) out[str()] = payload(t);
    return out;
  };
  u8();
  str();
  return payload(TAG.compound);
}

// ---------------------------------------------------------------- blocks

/** The marker block that summons the king on Bedrock (blocks/castle_heart.json). */
export const CASTLE_HEART = `${NS}:castle_heart`;

/** Each kind of block in the layout, per edition. Java properties are strings. */
const BLOCKS = {
  air: { bedrock: ['minecraft:air'], java: ['minecraft:air'] },
  bricks: { bedrock: ['minecraft:stone_bricks'], java: ['minecraft:stone_bricks'] },
  mossy_bricks: { bedrock: ['minecraft:mossy_stone_bricks'], java: ['minecraft:mossy_stone_bricks'] },
  cracked_bricks: { bedrock: ['minecraft:cracked_stone_bricks'], java: ['minecraft:cracked_stone_bricks'] },
  cobble: { bedrock: ['minecraft:cobblestone'], java: ['minecraft:cobblestone'] },
  mossy_cobble: { bedrock: ['minecraft:mossy_cobblestone'], java: ['minecraft:mossy_cobblestone'] },
  gravel: { bedrock: ['minecraft:gravel'], java: ['minecraft:gravel'] },
  keep_floor: { bedrock: ['minecraft:polished_blackstone_bricks'], java: ['minecraft:polished_blackstone_bricks'] },
  cracked_floor: { bedrock: ['minecraft:cracked_polished_blackstone_bricks'], java: ['minecraft:cracked_polished_blackstone_bricks'] },
  // Java places the king with the castle; Bedrock needs the marker, which turns into floor.
  king_marker: { bedrock: [CASTLE_HEART], java: ['minecraft:polished_blackstone_bricks'] },
  planks: { bedrock: ['minecraft:dark_oak_planks'], java: ['minecraft:dark_oak_planks'] },
  bars: { bedrock: ['minecraft:iron_bars'], java: ['minecraft:iron_bars', { east: 'true', west: 'true', north: 'false', south: 'false', waterlogged: 'false' }] },
  cobweb: { bedrock: ['minecraft:web'], java: ['minecraft:cobweb'] },
  gold: { bedrock: ['minecraft:gold_block'], java: ['minecraft:gold_block'] },
  seat: { bedrock: ['minecraft:purple_wool'], java: ['minecraft:purple_wool'] },
  carpet: { bedrock: ['minecraft:red_carpet'], java: ['minecraft:red_carpet'] },
  lantern: { bedrock: ['minecraft:soul_lantern', { hanging: byte(0) }], java: ['minecraft:soul_lantern', { hanging: 'false', waterlogged: 'false' }] },
  chest: {
    bedrock: ['minecraft:chest', { 'minecraft:cardinal_direction': 'south' }],
    java: ['minecraft:chest', { facing: 'south', type: 'single', waterlogged: 'false' }],
  },
  vault_chest: {
    bedrock: ['minecraft:chest', { 'minecraft:cardinal_direction': 'north' }],
    java: ['minecraft:chest', { facing: 'north', type: 'single', waterlogged: 'false' }],
  },
};

/** Which loot table each kind of chest is filled from (castle and castle_vault). */
const CHEST_LOOT = { chest: 'castle', vault_chest: 'castle_vault' };

/** The chests' loot, for both editions: { table: { rolls, entries } }. */
export const CHEST_TABLES = {};

/** The treasure in the chest beside the throne (both editions' loot tables). */
export const CASTLE_LOOT = [
  { item: 'gold_ingot', min: 2, max: 6, weight: 10 },
  { item: 'gold_nugget', min: 4, max: 12, weight: 10 },
  { item: 'iron_ingot', min: 1, max: 4, weight: 8 },
  { item: 'emerald', min: 1, max: 3, weight: 6 },
  { item: 'rotten_flesh', min: 2, max: 6, weight: 8 },
  { item: 'golden_apple', min: 1, max: 1, weight: 3 },
  { item: 'golden_carrot', min: 2, max: 5, weight: 5 },
  { item: 'diamond', min: 1, max: 2, weight: 2 },
];
export const CASTLE_ROLLS = [4, 7];
CHEST_TABLES.castle = { rolls: CASTLE_ROLLS, entries: CASTLE_LOOT };

/** The hidden vault under the keep: the king's best treasure. */
CHEST_TABLES.castle_vault = {
  rolls: [5, 8],
  entries: [
    { item: 'diamond', min: 2, max: 5, weight: 8 },
    { item: 'gold_ingot', min: 6, max: 14, weight: 8 },
    { item: 'emerald', min: 4, max: 10, weight: 8 },
    { item: 'gold_block', min: 1, max: 3, weight: 6 },
    { item: 'golden_apple', min: 1, max: 3, weight: 6 },
    { item: 'experience_bottle', min: 4, max: 10, weight: 6 },
    { item: 'name_tag', min: 1, max: 1, weight: 3 },
    { item: 'diamond_horse_armor', min: 1, max: 1, weight: 3 },
    { item: 'enchanted_golden_apple', min: 1, max: 1, weight: 2 },
  ],
};

function forEachBlock(layout, fn) {
  const [sx, sy, sz] = layout.size;
  for (let x = 0; x < sx; x++) for (let y = 0; y < sy; y++) for (let z = 0; z < sz; z++) fn(x, y, z, layout.at(x, y, z));
}

/** The castle as a Bedrock .mcstructure. */
export function castleMcstructure() {
  const layout = castleLayout();
  const palette = [], seen = new Map(), indices = [], positionData = {};
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return indices.push(-1);
    if (!seen.has(kind)) {
      const [name, states = {}] = BLOCKS[kind].bedrock;
      seen.set(kind, palette.length);
      palette.push({ name, states, version: BLOCK_VERSION });
    }
    if (CHEST_LOOT[kind]) {
      positionData[String(indices.length)] = {
        block_entity_data: {
          id: 'Chest', isMovable: byte(1), Findable: byte(0), x, y, z,
          LootTable: `loot_tables/chests/${NS}_${CHEST_LOOT[kind]}.json`, LootTableSeed: 0, Items: list('compound', []),
        },
      };
    }
    indices.push(seen.get(kind));
  });
  return writeNbt({
    format_version: 1,
    size: list('int', layout.size),
    structure: {
      block_indices: list('list', [list('int', indices), list('int', indices.map(() => -1))]),
      entities: list('compound', []),
      palette: { default: { block_palette: list('compound', palette), block_position_data: positionData } },
    },
    structure_world_origin: list('int', [0, 0, 0]),
  });
}

/** The castle as a Java structure template, with the king in his throne room. */
export function castleJavaTemplate() {
  const layout = castleLayout();
  const palette = [], seen = new Map(), blocks = [];
  forEachBlock(layout, (x, y, z, kind) => {
    if (!kind) return;
    if (!seen.has(kind)) {
      const [Name, props] = BLOCKS[kind].java;
      seen.set(kind, palette.length);
      palette.push(props ? { id: Name, properties: props } : { id: Name });
    }
    const block = { pos: list('int', [x, y, z]), state: seen.get(kind) };
    if (CHEST_LOOT[kind]) block.nbt = { id: 'minecraft:chest', LootTable: `${NS}:chests/${CHEST_LOOT[kind]}` };
    blocks.push(block);
  });
  const [mx, my, mz] = layout.marker;
  const king = [mx, my + 1, mz];
  const root = {
    DataVersion: JAVA_DATA_VERSION,
    size: list('int', layout.size),
    palette: list('compound', palette),
    blocks: list('compound', blocks),
    entities: list('compound', [{
      pos: list('double', [king[0] + 0.5, king[1], king[2] + 0.5].map(double)),
      blockPos: list('int', king),
      nbt: { id: `${NS}:zombie_king`, PersistenceRequired: byte(1) },
    }]),
  };
  return gzipSync(writeNbt(root, { little: false }));
}

export { CASTLE };
