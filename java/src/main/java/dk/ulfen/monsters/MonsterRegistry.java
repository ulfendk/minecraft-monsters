package dk.ulfen.monsters;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

import dk.ulfen.monsters.entity.ElementalMonster;
import dk.ulfen.monsters.entity.FlyingElemental;
import dk.ulfen.monsters.entity.SwimmingElemental;
import dk.ulfen.monsters.species.Species;
import dk.ulfen.monsters.species.SpeciesRegistry;
import net.fabricmc.fabric.api.biome.v1.BiomeModifications;
import net.fabricmc.fabric.api.biome.v1.BiomeSelectionContext;
import net.fabricmc.fabric.api.biome.v1.BiomeSelectors;
import net.fabricmc.fabric.api.creativetab.v1.FabricCreativeModeTab;
import net.fabricmc.fabric.api.object.builder.v1.entity.FabricDefaultAttributeRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.tags.BiomeTags;
import net.minecraft.tags.FluidTags;
import net.minecraft.tags.TagKey;
import net.minecraft.util.RandomSource;
import net.minecraft.world.Difficulty;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.entity.SpawnPlacementTypes;
import net.minecraft.world.entity.SpawnPlacements;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.core.component.DataComponents;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.EquipmentSlotGroup;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.world.item.equipment.Equippable;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.SpawnEggItem;
import net.minecraft.world.level.ServerLevelAccessor;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.Biomes;
import net.minecraft.world.level.levelgen.Heightmap;

/** Everything the mod adds to the game registries: the monsters, their spawn eggs and drops. */
public final class MonsterRegistry {
	/** Entity types by species id, in the order of src/monsters/index.mjs. */
	public static final Map<String, EntityType<ElementalMonster>> TYPES = new LinkedHashMap<>();
	public static final Map<String, Item> SPAWN_EGGS = new LinkedHashMap<>();
	public static final Map<String, Item> ITEMS = new LinkedHashMap<>();

	private MonsterRegistry() {}

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(ElementalMonsters.MOD_ID, path);
	}

	public static EntityType<ElementalMonster> type(String speciesId) {
		EntityType<ElementalMonster> t = TYPES.get(speciesId);
		if (t == null) throw new IllegalArgumentException("Unknown monster " + speciesId);
		return t;
	}

	static void register() {
		for (Species s : SpeciesRegistry.all()) {
			ResourceKey<EntityType<?>> key = ResourceKey.create(Registries.ENTITY_TYPE, id(s.id()));
			EntityType.EntityFactory<ElementalMonster> factory = s.traits().flies() ? FlyingElemental::new : s.traits().swims() ? SwimmingElemental::new : ElementalMonster::new;
			EntityType.Builder<ElementalMonster> builder = EntityType.Builder.of(factory, MobCategory.MONSTER).sized(s.width(), s.height()).eyeHeight(s.height() * 0.85F).clientTrackingRange(10);
			if (s.traits().fireImmune()) builder.fireImmune();
			EntityType<ElementalMonster> type = Registry.register(BuiltInRegistries.ENTITY_TYPE, key, builder.build(key));
			TYPES.put(s.id(), type);
			FabricDefaultAttributeRegistry.register(type, ElementalMonster.createAttributes(s));
			registerSpawns(s, type);
			SPAWN_EGGS.put(s.id(), item(s.id() + "_spawn_egg", new Item.Properties().spawnEgg(type)));
		}
		for (String id : SpeciesRegistry.items()) {
			Integer armor = SpeciesRegistry.helmets().get(id);
			ITEMS.put(id, item(id, armor == null ? new Item.Properties() : helmet(id, armor)));
		}

		CreativeModeTab tab = FabricCreativeModeTab.builder()
			.title(Component.translatable("itemGroup." + ElementalMonsters.MOD_ID))
			.icon(() -> new ItemStack(SPAWN_EGGS.get("demon_brute")))
			.displayItems((params, out) -> {
				SPAWN_EGGS.values().forEach(out::accept);
				ITEMS.values().forEach(out::accept);
			})
			.build();
		Registry.register(BuiltInRegistries.CREATIVE_MODE_TAB, id("monsters"), tab);
	}

	/**
	 * A trophy worn on the head (crown, horns, bone helm). It has no armour texture,
	 * so its 3D item model is drawn on the head instead; it never wears out.
	 */
	private static Item.Properties helmet(String id, int armor) {
		return new Item.Properties().stacksTo(1)
			.component(DataComponents.EQUIPPABLE, Equippable.builder(EquipmentSlot.HEAD).setEquipSound(SoundEvents.ARMOR_EQUIP_GOLD).build())
			.attributes(ItemAttributeModifiers.builder()
				.add(Attributes.ARMOR, new AttributeModifier(id(id + "_armor"), armor, AttributeModifier.Operation.ADD_VALUE), EquipmentSlotGroup.HEAD)
				.build());
	}

	private static Item item(String name, Item.Properties props) {
		ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id(name));
		boolean egg = name.endsWith("_spawn_egg");
		return Registry.register(BuiltInRegistries.ITEM, key, egg ? new SpawnEggItem(props.setId(key)) : new Item(props.setId(key)));
	}

	// ---------------------------------------------------------------- spawning

	private static void registerSpawns(Species s, EntityType<ElementalMonster> type) {
		boolean water = s.spawn().stream().anyMatch(sp -> sp.placement().equals("water"));
		SpawnPlacements.register(type, water ? SpawnPlacementTypes.IN_WATER : SpawnPlacementTypes.ON_GROUND,
			water ? Heightmap.Types.OCEAN_FLOOR : Heightmap.Types.MOTION_BLOCKING_NO_LEAVES,
			(t, level, reason, pos, random) -> checkSpawn(s, t, level, reason, pos, random));
		for (Species.Spawn sp : s.spawn()) {
			Predicate<BiomeSelectionContext> where = sp.biomes().stream().map(MonsterRegistry::biomes).reduce(Predicate::or).orElse(c -> false);
			BiomeModifications.addSpawn(where, MobCategory.MONSTER, type, sp.weight(), sp.min(), sp.max());
		}
	}

	/** A spawn is allowed if any of the species' spawn entries allows it here (biome and placement). */
	private static boolean checkSpawn(Species s, EntityType<ElementalMonster> type, ServerLevelAccessor level, EntitySpawnReason reason, BlockPos pos, RandomSource random) {
		if (level.getDifficulty() == Difficulty.PEACEFUL) return false;
		boolean spawner = reason == EntitySpawnReason.SPAWNER || reason == EntitySpawnReason.TRIAL_SPAWNER;
		Holder<Biome> biome = level.getBiome(pos);
		for (Species.Spawn sp : s.spawn()) {
			if (!spawner && sp.biomes().stream().noneMatch(b -> inBiome(biome, b))) continue;
			boolean ok = switch (sp.placement()) {
				case "surface" -> Monster.checkMonsterSpawnRules(type, level, reason, pos, random);
				case "underground" -> pos.getY() < 40 && !level.canSeeSky(pos) && Monster.checkMonsterSpawnRules(type, level, reason, pos, random);
				case "nether" -> Monster.checkAnyLightMonsterSpawnRules(type, level, reason, pos, random);
				case "water" -> level.getFluidState(pos).is(FluidTags.WATER) && level.getFluidState(pos.above(3)).is(FluidTags.WATER) && Monster.isDarkEnoughToSpawn(level, pos, random);
				default -> false;
			};
			if (ok) return true;
		}
		return false;
	}

	/** Biome groups used in the shared spec (src/lib/behavior.mjs has the Bedrock tags). */
	private static final Map<String, List<Object>> BIOMES = new LinkedHashMap<>();

	static {
		BIOMES.put("mountains", List.of(BiomeTags.IS_MOUNTAIN));
		BIOMES.put("forest", List.of(BiomeTags.IS_FOREST));
		BIOMES.put("plains", List.of(Biomes.PLAINS, Biomes.SUNFLOWER_PLAINS));
		BIOMES.put("swamp", List.of(Biomes.SWAMP, Biomes.MANGROVE_SWAMP));
		BIOMES.put("ocean", List.of(BiomeTags.IS_OCEAN));
		BIOMES.put("river", List.of(BiomeTags.IS_RIVER));
		BIOMES.put("desert", List.of(Biomes.DESERT));
		BIOMES.put("badlands", List.of(BiomeTags.IS_BADLANDS));
		BIOMES.put("overworld", List.of(BiomeTags.IS_OVERWORLD));
		BIOMES.put("nether_wastes", List.of(Biomes.NETHER_WASTES));
		BIOMES.put("basalt_deltas", List.of(Biomes.BASALT_DELTAS));
		BIOMES.put("crimson_forest", List.of(Biomes.CRIMSON_FOREST));
		BIOMES.put("soul_sand_valley", List.of(Biomes.SOUL_SAND_VALLEY));
	}

	private static List<Object> group(String name) {
		List<Object> g = BIOMES.get(name);
		if (g == null) throw new IllegalArgumentException("Unknown biome group " + name);
		return g;
	}

	@SuppressWarnings("unchecked")
	private static Predicate<BiomeSelectionContext> biomes(String name) {
		List<Predicate<BiomeSelectionContext>> out = new ArrayList<>();
		List<ResourceKey<Biome>> keys = new ArrayList<>();
		for (Object o : group(name)) {
			if (o instanceof TagKey<?> tag) out.add(BiomeSelectors.tag((TagKey<Biome>) tag));
			else keys.add((ResourceKey<Biome>) o);
		}
		if (!keys.isEmpty()) out.add(BiomeSelectors.includeByKey(keys));
		return out.stream().reduce(Predicate::or).orElse(c -> false);
	}

	@SuppressWarnings("unchecked")
	private static boolean inBiome(Holder<Biome> biome, String name) {
		for (Object o : group(name)) {
			if (o instanceof TagKey<?> tag ? biome.is((TagKey<Biome>) tag) : biome.is((ResourceKey<Biome>) o)) return true;
		}
		return false;
	}
}
