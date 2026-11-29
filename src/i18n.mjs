// In-game texts (both editions) and website texts, in English and Danish.
import { NS } from './lib/constants.mjs';

export const LOCALES = ['en_US', 'da_DK'];

const GAME = {
  en_US: {
    description: 'Four block tall rock, lava, earth, water, air and fire monsters, two demons, a Zombie King, a Skeletal Mutant and a Mutant Creeper.',
    egg: (name) => `${name} Spawn Egg`,
    itemGroup: 'Elemental Monsters',
    roar: 'The Demon Brute roars!',
    summon: 'The Zombie King calls up his subjects!',
    castleHeart: 'Castle Heart',
  },
  da_DK: {
    description: 'Fire blokke høje sten-, lava-, jord-, vand-, luft- og ildmonstre, to dæmoner, en zombiekonge, en skeletmutant og en mutantcreeper.',
    egg: (name) => `${name}-spawnæg`,
    itemGroup: 'Elementmonstre',
    roar: 'Dæmonkæmpen brøler!',
    summon: 'Zombiekongen kalder sine undersåtter frem!',
    castleHeart: 'Slottets hjerte',
  },
};

/** Names of the monsters and their drops, per locale (the website uses the same). */
export const NAMES = {
  en_US: {
    monsters: {
      rock_golem: 'Rock Golem', lava_fiend: 'Lava Fiend', earth_titan: 'Earth Titan', water_elemental: 'Water Elemental',
      air_elemental: 'Air Elemental', fire_elemental: 'Fire Elemental', demon_brute: 'Demon Brute', demon_imp: 'Demon Imp',
      zombie_king: 'Zombie King', skeletal_mutant: 'Skeletal Mutant', mutant_creeper: 'Mutant Creeper',
    },
    items: {
      stone_heart: 'Stone Heart', magma_core: 'Magma Core', earth_clod: 'Earth Clod', tide_pearl: 'Tide Pearl',
      storm_feather: 'Storm Feather', living_ember: 'Living Ember', demon_horn: 'Demon Horn', imp_tail: 'Imp Tail',
      kings_crown: 'King’s Crown', mutant_bone: 'Mutant Bone', blast_core: 'Blast Core',
    },
  },
  da_DK: {
    monsters: {
      rock_golem: 'Stengolem', lava_fiend: 'Lavauhyre', earth_titan: 'Jordtitan', water_elemental: 'Vandelementar',
      air_elemental: 'Luftelementar', fire_elemental: 'Ildelementar', demon_brute: 'Dæmonkæmpe', demon_imp: 'Plageånd',
      zombie_king: 'Zombiekonge', skeletal_mutant: 'Skeletmutant', mutant_creeper: 'Mutantcreeper',
    },
    items: {
      stone_heart: 'Stenhjerte', magma_core: 'Magmakerne', earth_clod: 'Jordklump', tide_pearl: 'Tidevandsperle',
      storm_feather: 'Stormfjer', living_ember: 'Levende glød', demon_horn: 'Dæmonhorn', imp_tail: 'Plageåndshale',
      kings_crown: 'Kongekrone', mutant_bone: 'Mutantknogle', blast_core: 'Sprængkerne',
    },
  },
};

/** Bedrock .lang entries as [key, value] pairs (tools/java.mjs converts them for Java). */
export function langEntries(locale, { monsters, items, version }) {
  const g = GAME[locale];
  const n = NAMES[locale];
  return [
    ['pack.description', `${g.description} v${version}`],
    ...monsters.flatMap((m) => [
      [`entity.${NS}:${m.id}.name`, n.monsters[m.id]],
      [`item.spawn_egg.entity.${NS}:${m.id}.name`, g.egg(n.monsters[m.id])],
    ]),
    ...items.map((i) => [`item.${NS}:${i.id}.name`, n.items[i.id]]),
    [`${NS}.roar`, g.roar],
    [`${NS}.summon`, g.summon],
    [`tile.${NS}:castle_heart.name`, g.castleHeart],
    [`itemGroup.${NS}`, g.itemGroup],
  ];
}

// ---------------------------------------------------------------- website

export const LANGUAGES = {
  en: { label: 'English', dir: '', htmlLang: 'en', dateLocale: 'en-GB', locale: 'en_US' },
  da: { label: 'Dansk', dir: 'da', htmlLang: 'da', dateLocale: 'da-DK', locale: 'da_DK' },
};

const en = {
  allMods: 'All our mods',
  name: 'Elemental Monsters',
  title: 'Elemental Monsters – Minecraft add-on and mod',
  description: 'Elemental Monsters for Minecraft Bedrock and Java Edition: four block tall rock, lava, earth, water, air and fire monsters, two demons, a Zombie King, a Skeletal Mutant and a Mutant Creeper, each with its own power. Free download.',
  tagline: 'Rock, lava, earth, water, air and fire have woken up – and they are four blocks tall. Two demons have followed them out of the Nether, and the Overworld’s own monsters have grown to match: a Zombie King, a Skeletal Mutant and a Mutant Creeper. Each one has its own power, and each leaves something behind when it falls.',
  download: 'iPad, phone, console & Windows: Bedrock',
  downloadJava: 'Mac & PC: Java Edition',
  which: '<b>Which one do I need?</b> Playing on an <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch or Minecraft for Windows? That is <b>Bedrock Edition</b> – take the first download. Playing on a computer with the Minecraft <b>Java Edition</b> launcher (Mac, Windows or Linux)? Take the Java download. Not sure? If you bought Minecraft in the App Store or Google Play, it is Bedrock.',
  bedrockTitle: 'Install on iPad, phone, console or Windows (Bedrock)',
  javaTitle: 'Install on Mac or PC (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} on your Windows PC, Android phone or tablet, or iPhone or iPad.`,
    '<strong>Open the file.</strong> Minecraft starts and imports both packs.',
    '<strong>Create or edit a world.</strong> Under <em>Behavior Packs</em>, turn on <em>Elemental Monsters</em>. The resource pack is added automatically.',
    '<strong>Explore</strong> at night or go to the Nether – or use the spawn eggs from the creative inventory. The monsters don’t spawn on Peaceful.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Install</strong> ${fabric} for Minecraft 26.3.`,
    `<strong>Download</strong> ${jar}, plus ${api} and ${gecko}.`,
    '<strong>Put all three files</strong> in your <em>mods</em> folder and start Minecraft with the Fabric profile.',
    '<strong>Explore</strong> at night or go to the Nether, or find the spawn eggs in the <em>Elemental Monsters</em> creative tab.',
  ],
  serverNote: (bp, rp) => `Running a server? Use the separate ${bp('behavior pack')} and ${rp('resource pack')}. Xbox, PlayStation and Switch can’t import add-ons from files, but you can join a world or Realm that has the add-on.`,
  upgradeTitle: 'Upgrading to a new version',
  upgradeSteps: [
    '<strong>Download the new version</strong> and open the file. A newer version replaces the one you have, and your worlds use it the next time you load them.',
    '<strong>Still running the old version?</strong> (or Minecraft says it is already installed): go to <em>Settings → Storage</em>, delete Elemental Monsters under both <em>Resource Packs</em> and <em>Behavior Packs</em>, then open the new file again.',
    '<strong>Check the world:</strong> in the world’s <em>Edit</em> screen, under <em>Behavior Packs</em> and <em>Resource Packs</em>, make sure Elemental Monsters is active. A world you imported or downloaded can carry its own old copy: deactivate it there, save, and activate the new one.',
  ],
  upgradeServer: 'On a server, replace the add-on’s folders in <em>behavior_packs</em> and <em>resource_packs</em> with the new ones and restart it.',
  upgradeJava: 'Delete the old Elemental Monsters jar from your <em>mods</em> folder and put the new one in its place. Keep only one version in the folder. If the new version needs a newer Fabric API or GeckoLib, update those too.',
  allVersions: 'All versions',
  latestVersion: 'Latest version',
  released: 'released',
  install: 'Install',
  monstersTitle: 'The monsters',
  monstersLede: 'All eleven are as big as a werewolf on its hind legs: about four blocks tall. They hunt players and villagers, and iron golems fight them.',
  whereLabel: 'Where',
  powerLabel: 'Power',
  dropLabel: 'Drops',
  monsters: {
    rock_golem: ['Mountains at night, and dark caves.', 'Made of stone: takes half damage from everything, can’t be knocked back and never takes fall damage.'],
    lava_fiend: ['Nether Wastes and Basalt Deltas.', 'Can’t be burned, wades through lava, and sets everything it hits on fire.'],
    earth_titan: ['Forests, plains and swamps at night.', 'Pounds the ground: everything within four blocks of its blow is hurt and slowed.'],
    water_elemental: ['Oceans and rivers at night.', 'Swims fast and never drowns. Its blows leave you slow and weak.'],
    air_elemental: ['Mountains at night.', 'Flies, and its blows throw you high into the air. Mind the fall.'],
    fire_elemental: ['Deserts and badlands at night, and the Nether Wastes.', 'Throws bursts of fireballs from a distance. It can’t be burned – but water and rain hurt it.'],
    demon_brute: ['Crimson Forests and Soul Sand Valleys.', 'Can’t be burned. Every few seconds it roars, hurting and throwing back everyone close by.'],
    demon_imp: ['All over the Nether, and rarely the Overworld at night.', 'Quick and can’t be burned. It blinks from place to place, and when you hit it, it may vanish and appear behind you.'],
    zombie_king: ['His castle, and anywhere in the Overworld at night.', 'Undead. When it sees you, it raises its arms and calls zombies up out of the ground to fight for it. Its crown keeps the sun off.'],
    skeletal_mutant: ['The Overworld at night, caves, and Soul Sand Valleys.', 'Undead, with four arms and a bow of bone: it looses volleys of three arrows. Burns in the sun.'],
    mutant_creeper: ['Anywhere in the Overworld at night.', 'Get close and it hisses, swells up and explodes – without dying. Explosions can’t hurt it, and it does it again a few seconds later. Like a creeper, it blows holes in the ground.'],
  },
  castleTitle: 'The Zombie King’s castle',
  castleLede: 'Out on the plains, in forests, taigas, savannas and deserts stand ruined castles of mossy stone: a curtain wall with four towers and a gate, and a keep at the back. In the throne room a red carpet runs up to a golden throne – and the Zombie King stands in front of it, waiting. He never leaves his castle for long. Beside the throne is his treasure chest: gold, emeralds, golden apples and, with luck, a diamond. And they say the king has hidden his greatest treasure somewhere under the castle – look closely at the floor of the keep. The castles generate in newly explored land.',
  castleOutside: 'From outside: the gate is in the front wall.',
  castleInside: 'Cut away: the throne room, the king and his treasure.',
  featuresTitle: 'How to survive them',
  features: [
    ['Rock Golem', 'Strong weapons and patience: it hits very hard but walks slowly. Keep your distance between blows.'],
    ['Lava Fiend', 'Drink a Potion of Fire Resistance, and never fight it next to lava.'],
    ['Water and fire', 'Water Elementals are much weaker on land. Fire Elementals hate water: fight one in the rain or splash it into a river.'],
    ['Air Elemental', 'Feather Falling boots, or a water bucket ready to catch your fall.'],
    ['Demons', 'Bring a shield and back off when the Brute rears up to roar. Imps teleport: fight with your back to a wall.'],
    ['Undead', 'Smite works on the Zombie King and the Skeletal Mutant. Storm the castle in daylight, when his subjects burn, and kill the king fast before they pile up, and lure the mutant out into the sun – or hide behind a shield from its arrows.'],
    ['Mutant Creeper', 'When it hisses, run! Fight it with a bow, step back each time it starts to swell, and keep it away from your house.'],
    ['Peaceful', 'On Peaceful difficulty the monsters never spawn and never hunt players.'],
  ],
  itemsTitle: 'What they leave behind',
  itemsLede: 'Every monster drops its own trophy, plus a few ordinary things. Three of them you can wear on your head: the King’s Crown (2 armour), the Demon Horn – a circlet with a demon’s horns (3 armour) – and the Mutant Bone, a helm of bone (2 armour). They never wear out.',
  footerSource: (src, issues) => `Elemental Monsters is free and open source. ${src('Source code on GitHub')} · ${issues('Report a problem')}`,
  footerLegal: 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.',
};

const da = {
  allMods: 'Alle vores mods',
  name: 'Elementmonstre',
  title: 'Elementmonstre – tilføjelse og mod til Minecraft',
  description: 'Elementmonstre til Minecraft Bedrock og Java Edition: fire blokke høje sten-, lava-, jord-, vand-, luft- og ildmonstre, to dæmoner, en zombiekonge, en skeletmutant og en mutantcreeper, hver med sin egen kraft. Gratis download.',
  tagline: 'Sten, lava, jord, vand, luft og ild er vågnet – og de er fire blokke høje. To dæmoner er fulgt efter dem ud af Nether, og Oververdenens egne monstre er vokset med: en zombiekonge, en skeletmutant og en mutantcreeper. Hver af dem har sin egen kraft, og hver efterlader noget, når den falder.',
  download: 'iPad, telefon, konsol & Windows: Bedrock',
  downloadJava: 'Mac & pc: Java Edition',
  which: '<b>Hvilken skal jeg bruge?</b> Spiller du på <b>iPad</b>, iPhone, Android, Xbox, PlayStation, Switch eller Minecraft til Windows? Så er det <b>Bedrock Edition</b> – tag den første download. Spiller du på en computer med Minecraft <b>Java Edition</b>-launcheren (Mac, Windows eller Linux)? Så tag Java-downloaden. I tvivl? Hvis Minecraft er købt i App Store eller Google Play, er det Bedrock.',
  bedrockTitle: 'Installér på iPad, telefon, konsol eller Windows (Bedrock)',
  javaTitle: 'Installér på Mac eller pc (Java Edition)',
  steps: (link) => [
    `<strong>Download</strong> ${link} på din Windows-pc, Android-telefon eller -tablet, iPhone eller iPad.`,
    '<strong>Åbn filen.</strong> Minecraft starter og importerer begge pakker.',
    '<strong>Opret eller redigér en verden.</strong> Slå <em>Elemental Monsters</em> til under <em>Adfærdspakker</em>. Ressourcepakken kommer automatisk med.',
    '<strong>Gå på opdagelse</strong> om natten eller tag til Nether – eller brug spawnæggene fra den kreative oversigt. Monstrene dukker ikke op på Fredelig.',
  ],
  javaSteps: (jar, fabric, api, gecko) => [
    `<strong>Installér</strong> ${fabric} til Minecraft 26.3.`,
    `<strong>Download</strong> ${jar} samt ${api} og ${gecko}.`,
    '<strong>Læg alle tre filer</strong> i din <em>mods</em>-mappe, og start Minecraft med Fabric-profilen.',
    '<strong>Gå på opdagelse</strong> om natten eller tag til Nether, eller find spawnæggene under fanen <em>Elementmonstre</em> i kreativ tilstand.',
  ],
  serverNote: (bp, rp) => `Kører du en server? Brug den separate ${bp('adfærdspakke')} og ${rp('ressourcepakke')}. Xbox, PlayStation og Switch kan ikke importere tilføjelser fra filer, men du kan deltage i en verden eller Realm, der har tilføjelsen.`,
  upgradeTitle: 'Opdatering til en ny version',
  upgradeSteps: [
    '<strong>Hent den nye version</strong>, og åbn filen. En nyere version erstatter den, du har, og dine verdener bruger den, næste gang du åbner dem.',
    '<strong>Kører den gamle version stadig?</strong> (eller siger Minecraft, at den allerede er installeret): Gå til <em>Indstillinger → Lagerplads</em>, slet Elemental Monsters under både <em>Ressourcepakker</em> og <em>Adfærdspakker</em>, og åbn så den nye fil igen.',
    '<strong>Tjek verdenen:</strong> Sørg for, at Elemental Monsters er slået til under <em>Adfærdspakker</em> og <em>Ressourcepakker</em>, når du redigerer verdenen. En verden, du har importeret eller hentet, kan have sin egen gamle kopi med: Slå den fra dér, gem, og slå den nye til.',
  ],
  upgradeServer: 'På en server skal du erstatte tilføjelsens mapper i <em>behavior_packs</em> og <em>resource_packs</em> med de nye og genstarte den.',
  upgradeJava: 'Slet den gamle Elemental Monsters-jar fra din <em>mods</em>-mappe, og læg den nye i stedet. Hav kun én version i mappen. Kræver den nye version en nyere Fabric API eller GeckoLib, så opdatér dem også.',
  allVersions: 'Alle versioner',
  latestVersion: 'Nyeste version',
  released: 'udgivet',
  install: 'Installér',
  monstersTitle: 'Monstrene',
  monstersLede: 'Alle elleve er lige så store som en varulv på bagbenene: omkring fire blokke høje. De jager spillere og landsbyboere, og jerngolemmer kæmper mod dem.',
  whereLabel: 'Hvor',
  powerLabel: 'Kraft',
  dropLabel: 'Efterlader',
  monsters: {
    rock_golem: ['Bjerge om natten og mørke huler.', 'Lavet af sten: tager kun halv skade af alt, kan ikke skubbes tilbage og tager aldrig faldskade.'],
    lava_fiend: ['Nether-ødemarker og basaltdeltaer.', 'Kan ikke brænde, vader gennem lava og sætter ild til alt, den rammer.'],
    earth_titan: ['Skove, sletter og sumpe om natten.', 'Hamrer i jorden: alt inden for fire blokke af slaget bliver såret og sløvet.'],
    water_elemental: ['Have og floder om natten.', 'Svømmer hurtigt og drukner aldrig. Dens slag gør dig langsom og svag.'],
    air_elemental: ['Bjerge om natten.', 'Flyver, og dens slag kaster dig højt op i luften. Pas på faldet.'],
    fire_elemental: ['Ørkener og badlands om natten og Nether-ødemarker.', 'Kaster salver af ildkugler på afstand. Den kan ikke brænde – men vand og regn gør ondt på den.'],
    demon_brute: ['Karmoisinskove og sjælesanddale.', 'Kan ikke brænde. Med få sekunders mellemrum brøler den, så alle tæt på bliver såret og kastet tilbage.'],
    demon_imp: ['Over hele Nether og en sjælden gang i Oververdenen om natten.', 'Hurtig og kan ikke brænde. Den springer fra sted til sted, og når du rammer den, kan den forsvinde og dukke op bag dig.'],
    zombie_king: ['Sit slot, og overalt i Oververdenen om natten.', 'Udød. Når den ser dig, løfter den armene og kalder zombier op af jorden, som kæmper for den. Kronen skærmer den mod solen.'],
    skeletal_mutant: ['Oververdenen om natten, huler og sjælesanddale.', 'Udød, med fire arme og en bue af knogle: den skyder salver af tre pile. Brænder i solen.'],
    mutant_creeper: ['Overalt i Oververdenen om natten.', 'Kommer du tæt på, hvæser den, svulmer op og eksploderer – uden at dø. Eksplosioner kan ikke skade den, og få sekunder senere gør den det igen. Ligesom en creeper sprænger den huller i jorden.'],
  },
  castleTitle: 'Zombiekongens slot',
  castleLede: 'Ude på sletterne, i skove, tajga, savanner og ørkener står forfaldne slotte af mosgroet sten: en ringmur med fire tårne og en port og et borgtårn bagerst. I tronsalen løber en rød løber op til en gylden trone – og foran den står Zombiekongen og venter. Han forlader aldrig sit slot ret længe. Ved siden af tronen står hans skattekiste: guld, smaragder, gyldne æbler og, med lidt held, en diamant. Og man siger, at kongen har gemt sin største skat et sted under slottet – kig godt efter i gulvet i borgtårnet. Slottene dukker op i nyudforsket land.',
  castleOutside: 'Udefra: porten er i den forreste mur.',
  castleInside: 'Skåret over: tronsalen, kongen og hans skat.',
  featuresTitle: 'Sådan overlever du dem',
  features: [
    ['Stengolem', 'Stærke våben og tålmodighed: den slår meget hårdt, men går langsomt. Hold afstand mellem slagene.'],
    ['Lavauhyre', 'Drik en ildmodstandsdrik, og kæmp aldrig mod den ved siden af lava.'],
    ['Vand og ild', 'Vandelementarer er meget svagere på land. Ildelementarer hader vand: kæmp mod en i regnvejr, eller lok den ud i en flod.'],
    ['Luftelementar', 'Støvler med Fjerfald, eller en vandspand klar til at gribe dit fald.'],
    ['Dæmoner', 'Tag et skjold med, og træk dig tilbage, når kæmpen rejser sig for at brøle. Plageånder teleporterer: kæmp med ryggen mod en mur.'],
    ['Udøde', 'Smite (Hellig) virker på zombiekongen og skeletmutanten. Storm slottet om dagen, når hans undersåtter brænder, og dræb kongen hurtigt, før de hober sig op, og lok mutanten ud i solen – eller gem dig bag et skjold for dens pile.'],
    ['Mutantcreeper', 'Når den hvæser, så løb! Kæmp mod den med bue, træd tilbage, hver gang den begynder at svulme op, og hold den væk fra dit hus.'],
    ['Fredelig', 'På sværhedsgraden Fredelig dukker monstrene aldrig op og jager aldrig spillere.'],
  ],
  itemsTitle: 'Det efterlader de',
  itemsLede: 'Hvert monster efterlader sit eget trofæ og lidt almindelige ting. Tre af dem kan du have på hovedet: Kongekronen (2 i rustning), Dæmonhornet – en ring med et par dæmonhorn (3 i rustning) – og Mutantknoglen, en hjelm af knogle (2 i rustning). De slides aldrig op.',
  footerSource: (src, issues) => `Elementmonstre er gratis og open source. ${src('Kildekode på GitHub')} · ${issues('Meld et problem')}`,
  footerLegal: 'Ikke et officielt Minecraft-produkt. Ikke godkendt af eller tilknyttet Mojang eller Microsoft.',
};

export const STRINGS = { en, da };
