# Elemental Monsters

A Minecraft **Bedrock Edition** add-on and **Java Edition** (Fabric) mod. Rock, lava, earth, water, air and fire have woken up, and they are four blocks tall. Two demons have followed them out of the Nether, and the Overworld's own monsters have grown to match: a Zombie King, a Skeletal Mutant and a Mutant Creeper. Each monster has its own power, and each leaves a trophy behind when it falls.

**Download and info: https://ulfendk.github.io/minecraft-monsters/** (på dansk: https://ulfendk.github.io/minecraft-monsters/da/)

![All eleven monsters](https://ulfendk.github.io/minecraft-monsters/img/lineup.png)

## Features
All eleven are as big as a [werewolf](https://github.com/ulfendk/minecraft-werewolfs) in beast form, about 1.3 × 3.9 blocks. They hunt players and villagers, iron golems fight them, and none of them spawn on Peaceful.

| Monster | Where | Power | Drops |
| --- | --- | --- | --- |
| Rock Golem | Mountains at night, dark caves | Takes half damage, can't be knocked back, no fall damage | Stone Heart |
| Lava Fiend | Nether Wastes, Basalt Deltas | Fire immune, wades through lava, sets its targets on fire | Magma Core |
| Earth Titan | Forests, plains, swamps at night | Ground slam: everything within 4 blocks is hurt and slowed | Earth Clod |
| Water Elemental | Oceans and rivers at night | Swims fast, never drowns; its blows cause Slowness and Weakness | Tide Pearl |
| Air Elemental | Mountains at night | Flies; its blows throw you high into the air | Storm Feather |
| Fire Elemental | Deserts and badlands at night, Nether Wastes | Bursts of fireballs; fire immune, hurt by water and rain | Living Ember |
| Demon Brute | Crimson Forests, Soul Sand Valleys | Fire immune; roars, hurting and throwing back everyone close by | Demon Horn |
| Demon Imp | The Nether, rarely the Overworld at night | Fast, fire immune, teleports, may blink behind whoever hits it | Imp Tail |
| Zombie King | His castle, and the Overworld at night | Undead; calls zombies up out of the ground to fight for it | King's Crown |
| Skeletal Mutant | The Overworld at night, caves, Soul Sand Valleys | Undead, four arms; volleys of arrows; burns in the sun | Mutant Bone |
| Mutant Creeper | The Overworld at night | Swells up and explodes without dying, breaking blocks like a creeper; explosions can't hurt it | Blast Core |

### The Zombie King's castle
![The Zombie King's castle](https://ulfendk.github.io/minecraft-monsters/img/castle.png)

Ruined castles of mossy stone brick (23 × 23 blocks) generate on plains and in forests, taigas, savannas and deserts, in newly explored chunks: a curtain wall with four corner towers, a gate with a rusty portcullis, and a keep at the back. In the throne room a red carpet runs up to a golden throne, and the Zombie King stands in front of it. That king never despawns and stays within 20 blocks of his throne. Beside the throne is a treasure chest (gold, emeralds, golden apples, sometimes a diamond). Sealed in the foundation under the keep is a hidden vault with the king's best treasure; there's no way in but to dig, and a cracked tile in the keep's floor is the only clue.

### Helmets
Three trophies can be worn on the head, each as a 3D model: the King's Crown (2 armour), the Demon Horn as a horned circlet (3 armour) and the Mutant Bone as a bone helm (2 armour). They never wear out. The models are in `src/helmets.mjs`: an attachable on Bedrock, and on Java the item's model when it is on a head.

English and Danish texts.

## Install
1. Download `ElementalMonsters.mcaddon` from the [latest release](https://github.com/ulfendk/minecraft-monsters/releases/latest).
2. Open it on Windows, Android or iOS. Minecraft imports both packs.
3. In your world settings, turn on **Elemental Monsters** under *Behavior Packs*.

Requires Minecraft Bedrock 1.21.90 or newer.

### Java Edition
1. Install [Fabric Loader](https://fabricmc.net/use/installer/) for Minecraft 26.3.
2. Download `elemental-monsters-fabric-<version>.jar` from the [latest release](https://github.com/ulfendk/minecraft-monsters/releases/latest), plus [Fabric API](https://modrinth.com/mod/fabric-api) and [GeckoLib](https://modrinth.com/mod/geckolib).
3. Put all three in your `mods` folder.

## Development
Everything is generated from code, the same way as [Werewolves](https://github.com/ulfendk/minecraft-werewolfs): models, textures and animations come from the specs in `src/monsters/`.

```sh
npm ci
npm run build      # writes build/behavior_pack, build/resource_pack and the Java resources
npm run validate   # static checks, mostly for the resource pack (and that every monster is werewolf-sized)
npm run preview    # renders every monster to build/preview/*.png, and all of them side by side in sheet.png
npm run package    # dist/*.mcaddon and *.mcpack
npm run site       # the website, in build/site/
npm run test:server  # loads the packs in a Bedrock Dedicated Server, summons every monster and runs the self test (needs Docker)

cd java                       # Java edition (needs JDK 25; run `npm run build` first)
./gradlew build               # the Fabric mod jar in java/build/libs
./gradlew runGameTest         # server-side game tests: sizes, immunities and every power
./gradlew runClientGameTest   # starts a client and screenshots all the monsters
./gradlew runClient           # play it
```

The castle is one layout in `src/castle.mjs`, written by `tools/structure.mjs` as a Bedrock `.mcstructure` (placed by a world-generation feature) and as a Java structure template (placed by a jigsaw structure). Bedrock features can't place entities, so on Bedrock a marker block under the king's spot calls him up the first time the castle is near a player, then turns into floor; on Java he is in the template. `tools/castle-art.mjs` draws the castle for the website.

Each monster is one spec: stats, traits (fire immune, lava, swims, flies, hurt by water, no fall damage, undead, burns in the sun, blast-proof), a power, spawn rules, a body built with `src/lib/giant.mjs`, texture recipes and animations. On Bedrock, armour, fireballs, arrows and teleporting are entity components, and the other powers (burning, slams, soaking, gusts, roars, blinking, summoning, blasts) are in the Script API code in `src/packs/behavior_pack/scripts/main.js`, which reads the numbers from the generated `scripts/data.js`. On Java, one `ElementalMonster` class (with flying and swimming subclasses) reads the same numbers from `data/monsters/species.json`. `tools/java.mjs` writes the shared models, animations, textures, lang files, loot tables and species data to `java/src/generated/resources`.

| Path | What it is |
| --- | --- |
| `src/monsters/` | The eleven monsters: stats, power, spawning, model, texture recipe and animations |
| `src/castle.mjs` | The Zombie King's castle: one block layout for both editions |
| `src/helmets.mjs` | The trophies you can wear: their 3D models and armour |
| `src/items.mjs` | The eleven trophies the monsters drop |
| `src/i18n.mjs` | English and Danish texts for the game and the website |
| `src/lib/` | Generators: the giant body plan, model + UV packing, procedural and elemental textures, animations, entity JSON |
| `src/packs/` | Hand-written pack files, including the Script API code in `behavior_pack/scripts/` |
| `tools/` | Build, validation, preview renderer, packaging, website, server test, Java resources |
| `java/` | The Fabric mod (Java edition) |

### Releases
Bump `version` in `package.json`, add a section to `CHANGELOG.md`, then push a tag such as `v0.1.0`. The release workflow builds and tests both editions, publishes a GitHub Release with the files, and updates the website.

## Support

If you enjoy our mods, you can support us on [GitHub Sponsors](https://github.com/sponsors/ulfendk) or [Buy Me a Coffee](https://buymeacoffee.com/ulfendk).

## License
MIT. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
