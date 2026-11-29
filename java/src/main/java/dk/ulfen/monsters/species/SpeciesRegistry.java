package dk.ulfen.monsters.species;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.EntityType;

/** Loads data/monsters/species.json from the mod jar at startup. */
public final class SpeciesRegistry {
	private static final Map<String, Species> BY_ID = new LinkedHashMap<>();
	private static List<String> items = List.of();
	private static Map<String, Integer> helmets = Map.of();

	private SpeciesRegistry() {}

	public static void load() {
		if (!BY_ID.isEmpty()) return;
		List<Species> list = read("species.json", new TypeToken<List<Species>>() {});
		for (Species s : list) BY_ID.put(s.id(), s);
		items = read("items.json", new TypeToken<List<String>>() {});
		helmets = read("helmets.json", new TypeToken<Map<String, Integer>>() {});
	}

	private static <T> T read(String file, TypeToken<T> type) {
		try (InputStream in = SpeciesRegistry.class.getResourceAsStream("/data/monsters/" + file)) {
			if (in == null) throw new IllegalStateException(file + " missing from the mod jar (run `npm run build`)");
			return new Gson().fromJson(new InputStreamReader(in, StandardCharsets.UTF_8), type.getType());
		} catch (IOException e) {
			throw new IllegalStateException("Could not read " + file, e);
		}
	}

	public static Iterable<Species> all() {
		load();
		return BY_ID.values();
	}

	/** The elemental drops, by item id. */
	public static List<String> items() {
		load();
		return items;
	}

	/** Trophies that can be worn on the head, and their armour points (src/helmets.mjs). */
	public static Map<String, Integer> helmets() {
		load();
		return helmets;
	}

	public static Species get(String id) {
		load();
		Species s = BY_ID.get(id);
		if (s == null) throw new IllegalArgumentException("Unknown monster " + id);
		return s;
	}

	/** Species of one of our entity types (its registry path is the species id). */
	public static Species of(EntityType<?> type) {
		return get(BuiltInRegistries.ENTITY_TYPE.getKey(type).getPath());
	}
}
