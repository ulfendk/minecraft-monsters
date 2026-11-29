// The Zombie King's castle: a ruined square castle of mossy, cracked stone bricks
// with a curtain wall, four corner towers, a gatehouse with a rusty portcullis and
// a keep at the back. In the keep a red carpet runs to a golden throne; the king
// stands in front of it and his treasure chest sits beside it. Sealed in the
// foundation under the keep is his hidden vault, with no way in but to dig: a
// cracked tile in the keep's floor is the only clue.
//
// One layout, written as a Bedrock .mcstructure (tools/structure.mjs, placed by a
// world-generation feature) and as a Java structure template (placed by a jigsaw
// structure). Coordinates: x east, y up, z south; the gate is in the south wall.
// Below the ground (y < SKIRT) is a foundation, so the castle sits on uneven ground.

export const CASTLE = {
  size: 23, // the walls are 23 x 23 blocks
  skirt: 6, // foundation layers under the ground floor
  clear: 13, // air above the ground floor, up to the tower tops
  wall: 7, // curtain wall height
  tower: 5, // corner tower width
  towerHeight: 11,
  keep: { x: [6, 16], z: [0, 11], height: 10 },
  gate: { x: [10, 12], height: 4 },
  // Where the king stands, the throne and the chest, relative to the ground floor.
  king: [11, 0, 5],
  throne: [11, 0, 2],
  chest: [14, 0, 2],
  // The hidden vault: its inside (x, z ranges) between these heights below the
  // ground floor, its chest, and the cracked floor tile above it.
  vault: { x: [9, 13], z: [3, 8], y: [-5, -3], chest: [11, -5, 8], hint: [13, -1, 7] },
  // How far the king strays from his throne room.
  homeRadius: 20,
  // Rarity: Bedrock places one in about this many chunks of suitable land; Java
  // spaces them on a grid of this many chunks.
  bedrockChance: 500,
  javaSpacing: 28,
  javaSeparation: 10,
};

/** A small deterministic hash in [0, 1) so the ruin is the same every build. */
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Weathered stone brick: mostly plain, some mossy, some cracked. */
function brick(x, y, z) {
  const r = hash(x, y, z);
  return r < 0.22 ? 'mossy_bricks' : r < 0.34 ? 'cracked_bricks' : 'bricks';
}

/**
 * The castle as [sx, sy, sz] and a function giving the kind of block at each
 * position (see BLOCKS in tools/structure.mjs), or null to leave the world alone.
 */
export function castleLayout() {
  const C = CASTLE;
  const N = C.size, S = C.skirt, last = N - 1;
  const sy = S + C.clear;
  const inTower = (x, z) => (x < C.tower || x > last - C.tower) && (z < C.tower || z > last - C.tower);
  const towerEdge = (x, z) => {
    const tx = x < C.tower ? x : x - (N - C.tower), tz = z < C.tower ? z : z - (N - C.tower);
    return tx === 0 || tz === 0 || tx === C.tower - 1 || tz === C.tower - 1;
  };
  const perimeter = (x, z) => x === 0 || z === 0 || x === last || z === last;
  const k = C.keep;
  const inKeep = (x, z) => x >= k.x[0] && x <= k.x[1] && z >= k.z[0] && z <= k.z[1];
  const keepEdge = (x, z) => x === k.x[0] || x === k.x[1] || z === k.z[0] || z === k.z[1];
  const [tx, , tz] = C.throne;
  const [cx, , cz] = C.chest;
  const [kx, , kz] = C.king;

  const v = C.vault;
  const inVault = (x, h, z) => x >= v.x[0] && x <= v.x[1] && z >= v.z[0] && z <= v.z[1] && h >= v.y[0] && h <= v.y[1];
  const aroundVault = (x, h, z) => x >= v.x[0] - 1 && x <= v.x[1] + 1 && z >= v.z[0] - 1 && z <= v.z[1] + 1 && h >= v.y[0] - 1 && h < -1;

  const at = (x, y, z) => {
    const h = y - S; // height above the ground floor
    // The hidden vault: gold, a lantern, cobwebs and the king's best treasure.
    if (inVault(x, h, z)) {
      if (x === v.chest[0] && h === v.chest[1] && z === v.chest[2]) return 'vault_chest';
      if (h === v.y[0] && z === v.z[0] && x <= v.x[0] + 1) return 'gold';
      if (h === v.y[0] + 1 && z === v.z[0] && x === v.x[0]) return 'gold';
      if (h === v.y[0] && x === v.x[1] && z === v.z[0]) return 'lantern';
      if (h === v.y[1] && (x === v.x[0] || x === v.x[1]) && hash(x, y, z) < 0.6) return 'cobweb';
      return 'air';
    }
    if (aroundVault(x, h, z)) return h === v.y[0] - 1 ? 'keep_floor' : brick(x, y, z);
    if (h === -1 && x === v.hint[0] && z === v.hint[2]) return 'cracked_floor';
    // Foundation, and the courtyard paving on top of it.
    if (h < 0) {
      if (h === -1 && inKeep(x, z) && !keepEdge(x, z)) return x === kx && z === kz ? 'king_marker' : 'keep_floor';
      if (h === -1) return hash(x, 7, z) < 0.25 ? 'gravel' : hash(x, 9, z) < 0.3 ? 'mossy_cobble' : 'cobble';
      return hash(x, y, z) < 0.3 ? 'mossy_cobble' : 'cobble';
    }

    // Corner towers: hollow, with a door into the courtyard and arrow slits.
    if (inTower(x, z)) {
      if (!towerEdge(x, z)) {
        if (h === C.towerHeight - 1) return 'planks'; // a roof to stand on
        if ((h === C.towerHeight - 2) && hash(x, y, z) < 0.5) return 'cobweb';
        return 'air';
      }
      if (h < C.towerHeight) {
        const tx2 = x < C.tower ? x : x - (N - C.tower), tz2 = z < C.tower ? z : z - (N - C.tower);
        const mid = (v) => v === 2;
        const inner = (x < C.tower ? tx2 === C.tower - 1 : tx2 === 0) || (z < C.tower ? tz2 === C.tower - 1 : tz2 === 0);
        // Door on the courtyard side of the tower (the side facing the middle of the castle along z).
        const doorSide = z < C.tower ? tz2 === C.tower - 1 : tz2 === 0;
        if (doorSide && mid(tx2) && h < 2) return 'air';
        if (!inner && (mid(tx2) || mid(tz2)) && (h === 4 || h === 7)) return 'air'; // arrow slits
        return brick(x, y, z);
      }
      if (h === C.towerHeight) return (x + z) % 2 === 0 && hash(x, y, z) > 0.12 ? brick(x, y, z) : 'air';
      return 'air';
    }

    // Curtain wall with battlements, and the gate in the south wall.
    if (perimeter(x, z)) {
      const g = C.gate;
      if (z === last && x >= g.x[0] && x <= g.x[1] && h < g.height) return h === g.height - 1 ? 'bars' : 'air';
      if (h < C.wall) return brick(x, y, z);
      if (h === C.wall) return (x + z) % 2 === 0 && hash(x, y, z) > 0.15 ? brick(x, y, z) : 'air';
      return 'air';
    }

    // The keep, its throne room and the king's treasure.
    if (inKeep(x, z)) {
      if (keepEdge(x, z)) {
        // Door in the front of the keep, windows high up in its sides.
        if (z === k.z[1] && x >= 10 && x <= 12 && h < 3) return 'air';
        if (h < k.height) {
          if ((x === k.x[0] || x === k.x[1]) && h === 6 && (z === 4 || z === 8)) return 'bars';
          return brick(x, y, z);
        }
        if (h === k.height) return (x + z) % 2 === 0 ? brick(x, y, z) : 'air';
        return 'air';
      }
      if (h === k.height - 1) return 'planks'; // roof
      if (h >= k.height) return 'air';
      // The throne: a golden back and arms round a purple seat.
      if (x === tx && z === tz - 1 && h < 3) return 'gold';
      if ((x === tx - 1 || x === tx + 1) && z === tz && h === 0) return 'gold';
      if (x === tx && z === tz && h === 0) return 'seat';
      if (x === cx && z === cz && h === 0) return 'chest';
      // Red carpet from the door to the throne.
      if (x === tx && z > tz && h === 0) return 'carpet';
      // Soul lanterns either side of the carpet, cobwebs in the upper corners.
      if (h === 0 && (x === k.x[0] + 1 || x === k.x[1] - 1) && (z === 4 || z === 8)) return 'lantern';
      if (h >= k.height - 3 && (x === k.x[0] + 1 || x === k.x[1] - 1) && hash(x, y, z) < 0.45) return 'cobweb';
      return 'air';
    }

    // The open courtyard (clears any hill the castle is built into).
    return 'air';
  };
  return { size: [N, sy, N], at, marker: [kx, S - 1, kz] };
}
