package dk.ulfen.monsters.species;

import java.util.List;

import org.jspecify.annotations.Nullable;

/**
 * One monster's stats, powers and spawn rules, generated from src/monsters/*.mjs into
 * data/monsters/species.json by tools/java.mjs (the same numbers as the Bedrock add-on).
 * Field names match the JSON; the power records are null for monsters without that power.
 */
public record Species(
	String id,
	double health,
	int xp,
	float width,
	float height,
	double speed,
	double swimSpeed,
	double flySpeed,
	double attack,
	double knockbackResistance,
	double followRange,
	float armor,
	String power,
	Traits traits,
	float burnSeconds,
	@Nullable Slam slam,
	@Nullable Drench drench,
	@Nullable Gust gust,
	@Nullable Ranged fireball,
	@Nullable Roar roar,
	@Nullable Teleport teleport,
	@Nullable Summon summon,
	@Nullable Ranged volley,
	@Nullable Blast blast,
	@Nullable String particle,
	Sounds sounds,
	List<Spawn> spawn,
	List<String> egg,
	List<String> animations,
	boolean castle,
	int homeRadius
) {
	public record Traits(boolean fireImmune, boolean lava, boolean swims, boolean flies, boolean waterSensitive, boolean noFall,
		boolean undead, boolean burnsInDaylight, boolean blastProof) {}

	public record Slam(double radius, float damage, int slowSeconds) {}

	public record Drench(int slowSeconds, int weaknessSeconds) {}

	public record Gust(double horizontal, double vertical) {}

	/** Fireballs (Fire Elemental) or arrows (Skeletal Mutant), shot in bursts. */
	public record Ranged(List<Float> interval, int burst, float range) {}

	public record Roar(double radius, float damage, double strength, double lift, int cooldown) {}

	public record Teleport(double range, int randomEvery) {}

	public record Summon(double radius, int count, int max, int cooldown) {}

	public record Blast(double trigger, int fuseTicks, float power, int cooldown) {}

	public record Sounds(String ambient, String hurt, String death, String step, float pitchMin, float pitchMax, int interval) {}

	public record Spawn(List<String> biomes, String placement, int weight, int min, int max) {}

	public boolean hasAnimation(String name) {
		return animations.contains(name);
	}
}
