package dk.ulfen.monsters.test;

import dk.ulfen.monsters.MonsterRegistry;
import dk.ulfen.monsters.entity.ElementalMonster;
import dk.ulfen.monsters.species.Species;
import dk.ulfen.monsters.species.SpeciesRegistry;
import net.fabricmc.fabric.api.gametest.v1.GameTest;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.tags.EntityTypeTags;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.Mob;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.equipment.Equippable;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.AABB;
import net.minecraft.core.registries.Registries;
import java.util.List;

/**
 * Server-side checks run by `./gradlew runGameTest` (and in CI): sizes, immunities
 * and each monster's power. Powers are triggered by calling doHurtTarget directly
 * on villagers that stand still.
 */
public class MonsterGameTests {
	private static final String MIDNIGHT = "monsters:midnight";

	private static ElementalMonster spawn(GameTestHelper helper, String id, int x, int z) {
		ElementalMonster m = helper.spawn(MonsterRegistry.type(id), new BlockPos(x, 1, z));
		m.setNoAi(true);
		return m;
	}

	private static Mob villager(GameTestHelper helper, int x, int z) {
		Mob v = helper.spawn(EntityTypes.VILLAGER, new BlockPos(x, 1, z));
		v.setNoAi(true);
		return v;
	}

	/** Every monster is as big as the werewolf in beast form: about four blocks tall. */
	@GameTest(maxTicks = 100)
	public void werewolfSized(GameTestHelper helper) {
		int x = 1;
		for (Species s : SpeciesRegistry.all()) {
			ElementalMonster m = spawn(helper, s.id(), x, 2);
			if (m.getBbHeight() < 3.5F || m.getBbHeight() > 4.1F) helper.fail(s.id() + " is " + m.getBbHeight() + " blocks tall");
			if (m.getBbWidth() < 0.9F) helper.fail(s.id() + " is only " + m.getBbWidth() + " blocks wide");
		}
		helper.succeed();
	}

	/** Lava, fire and the demons can't burn; the others can. */
	@GameTest(maxTicks = 100)
	public void fireImmunity(GameTestHelper helper) {
		for (Species s : SpeciesRegistry.all()) {
			boolean immune = MonsterRegistry.type(s.id()).fireImmune();
			if (immune != s.traits().fireImmune()) helper.fail(s.id() + " fire immune = " + immune);
		}
		if (!MonsterRegistry.type("lava_fiend").fireImmune() || MonsterRegistry.type("rock_golem").fireImmune()) helper.fail("Wrong fire immunity");
		helper.succeed();
	}

	/** Stone takes half damage. */
	@GameTest(maxTicks = 100)
	public void rockGolemArmor(GameTestHelper helper) {
		ElementalMonster golem = spawn(helper, "rock_golem", 2, 2);
		ElementalMonster titan = spawn(helper, "earth_titan", 5, 5);
		float g = golem.getHealth(), t = titan.getHealth();
		golem.hurtServer(helper.getLevel(), helper.getLevel().damageSources().magic(), 4.0F);
		titan.hurtServer(helper.getLevel(), helper.getLevel().damageSources().magic(), 4.0F);
		if (Math.abs(g - golem.getHealth() - 2.0F) > 0.01F) helper.fail("Rock golem lost " + (g - golem.getHealth()) + ", expected 2");
		if (Math.abs(t - titan.getHealth() - 4.0F) > 0.01F) helper.fail("Earth titan lost " + (t - titan.getHealth()) + ", expected 4");
		helper.succeed();
	}

	@GameTest(maxTicks = 100)
	public void lavaFiendBurns(GameTestHelper helper) {
		ElementalMonster fiend = spawn(helper, "lava_fiend", 2, 2);
		Mob v = villager(helper, 3, 4);
		fiend.doHurtTarget(helper.getLevel(), v);
		if (!v.isOnFire()) helper.fail("The Lava Fiend's target is not burning");
		helper.succeed();
	}

	@GameTest(maxTicks = 100)
	public void earthTitanSlams(GameTestHelper helper) {
		ElementalMonster titan = spawn(helper, "earth_titan", 2, 2);
		Mob hit = villager(helper, 3, 4);
		Mob bystander = villager(helper, 5, 2);
		float before = bystander.getHealth();
		titan.doHurtTarget(helper.getLevel(), hit);
		if (!bystander.hasEffect(MobEffects.SLOWNESS)) helper.fail("The bystander was not slowed");
		if (bystander.getHealth() >= before) helper.fail("The bystander was not hurt");
		helper.succeed();
	}

	@GameTest(maxTicks = 100)
	public void waterElementalDrenches(GameTestHelper helper) {
		ElementalMonster water = spawn(helper, "water_elemental", 2, 2);
		Mob v = villager(helper, 3, 4);
		v.igniteForSeconds(5);
		water.doHurtTarget(helper.getLevel(), v);
		if (!v.hasEffect(MobEffects.WEAKNESS) || !v.hasEffect(MobEffects.SLOWNESS)) helper.fail("The target is not slow and weak");
		if (v.isOnFire()) helper.fail("The target is still burning");
		helper.succeed();
	}

	@GameTest(maxTicks = 100)
	public void airElementalLaunches(GameTestHelper helper) {
		ElementalMonster air = spawn(helper, "air_elemental", 2, 2);
		Mob v = villager(helper, 3, 4);
		air.doHurtTarget(helper.getLevel(), v);
		if (v.getDeltaMovement().y < 0.5) helper.fail("The target was only thrown up at " + v.getDeltaMovement().y);
		helper.succeed();
	}

	/** Fire elementals are hurt by water, like blazes. */
	@GameTest(maxTicks = 100)
	public void fireHatesWater(GameTestHelper helper) {
		if (!spawn(helper, "fire_elemental", 2, 2).isSensitiveToWater()) helper.fail("The Fire Elemental is not hurt by water");
		if (spawn(helper, "water_elemental", 5, 5).isSensitiveToWater()) helper.fail("The Water Elemental is hurt by water");
		helper.succeed();
	}

	/** The Air Elemental flies and the Water Elemental breathes underwater. */
	@GameTest(maxTicks = 100)
	public void movement(GameTestHelper helper) {
		if (!(spawn(helper, "air_elemental", 2, 2).getNavigation() instanceof net.minecraft.world.entity.ai.navigation.FlyingPathNavigation)) helper.fail("The Air Elemental can't fly");
		if (!spawn(helper, "water_elemental", 5, 5).canBreatheUnderwater()) helper.fail("The Water Elemental can drown");
		helper.succeed();
	}

	/** The Demon Imp can blink to an open spot. */
	@GameTest(maxTicks = 100)
	public void impBlinks(GameTestHelper helper) {
		ElementalMonster imp = spawn(helper, "demon_imp", 1, 1);
		BlockPos to = helper.absolutePos(new BlockPos(5, 1, 5));
		if (!imp.blinkTo(to.getX() + 0.5, to.getY(), to.getZ() + 0.5)) helper.fail("The imp could not teleport");
		helper.succeed();
	}

	/** The Zombie King calls up zombies, and won't flood the world with them. */
	@GameTest(maxTicks = 100)
	public void zombieKingSummons(GameTestHelper helper) {
		ElementalMonster king = spawn(helper, "zombie_king", 4, 4);
		Mob v = villager(helper, 1, 1);
		int came = king.summonSubjects(helper.getLevel(), 3, v);
		if (came != 3) helper.fail("The Zombie King called up " + came + " zombies, expected 3");
		helper.assertEntityPresent(EntityTypes.ZOMBIE);
		helper.succeed();
	}

	/** The Zombie King and the Skeletal Mutant are undead; only the mutant burns in the sun. */
	@GameTest(maxTicks = 100)
	public void undead(GameTestHelper helper) {
		for (String id : new String[] {"zombie_king", "skeletal_mutant"}) {
			if (!MonsterRegistry.type(id).builtInRegistryHolder().is(EntityTypeTags.UNDEAD)) helper.fail(id + " is not undead");
		}
		if (!MonsterRegistry.type("skeletal_mutant").builtInRegistryHolder().is(EntityTypeTags.BURN_IN_DAYLIGHT)) helper.fail("The Skeletal Mutant doesn't burn in the sun");
		if (MonsterRegistry.type("zombie_king").builtInRegistryHolder().is(EntityTypeTags.BURN_IN_DAYLIGHT)) helper.fail("The Zombie King burns in the sun");
		if (MonsterRegistry.type("rock_golem").builtInRegistryHolder().is(EntityTypeTags.UNDEAD)) helper.fail("The Rock Golem is undead");
		helper.succeed();
	}

	/** The Skeletal Mutant looses arrows. */
	@GameTest(maxTicks = 100)
	public void skeletalMutantShoots(GameTestHelper helper) {
		ElementalMonster mutant = spawn(helper, "skeletal_mutant", 1, 1);
		Mob v = villager(helper, 6, 6);
		mutant.performRangedAttack(v, 1.0F);
		helper.succeedWhen(() -> helper.assertEntityPresent(EntityTypes.ARROW));
	}

	/** The Mutant Creeper's blast hurts what is close, breaks blocks and leaves the creeper unharmed. */
	@GameTest(maxTicks = 100)
	public void mutantCreeperBlasts(GameTestHelper helper) {
		ElementalMonster creeper = spawn(helper, "mutant_creeper", 3, 3);
		Mob v = villager(helper, 5, 3);
		BlockPos wall = new BlockPos(3, 2, 5);
		helper.setBlock(wall, Blocks.STONE);
		float creeperBefore = creeper.getHealth(), before = v.getHealth();
		creeper.startFuse();
		helper.runAfterDelay(40, () -> {
			if (v.isAlive() && v.getHealth() >= before) helper.fail("The villager was not hurt by the blast");
			if (!creeper.isAlive() || creeper.getHealth() < creeperBefore) helper.fail("The Mutant Creeper was hurt by its own blast");
			if (!helper.getBlockState(wall).isAir()) helper.fail("The blast did not break the stone next to it");
			helper.succeed();
		});
	}

	/**
	 * The Zombie King's castle loads as a structure, and its template brings the king
	 * and his treasure chest (the test runs inside the castle itself).
	 */
	@GameTest(structure = "monsters:castle", maxTicks = 100)
	public void castle(GameTestHelper helper) {
		if (helper.getLevel().registryAccess().lookupOrThrow(Registries.STRUCTURE).getValue(MonsterRegistry.id("castle")) == null) helper.fail("No castle structure");
		if (helper.getLevel().registryAccess().lookupOrThrow(Registries.STRUCTURE_SET).getValue(MonsterRegistry.id("castles")) == null) helper.fail("No castle structure set");
		AABB area = helper.getBounds();
		List<ElementalMonster> kings = helper.getLevel().getEntitiesOfClass(ElementalMonster.class, area, m -> m.species().id().equals("zombie_king"));
		if (kings.size() != 1) helper.fail(kings.size() + " kings in the castle, expected 1");
		if (!kings.get(0).isPersistenceRequired()) helper.fail("The castle's king may despawn");
		long chests = BlockPos.betweenClosedStream(area.deflate(0.5)).filter(p -> helper.getLevel().getBlockState(p).is(Blocks.CHEST)).count();
		if (chests != 2) helper.fail(chests + " chests in the castle, expected 2 (the throne room's and the hidden vault's)");
		helper.succeed();
	}

	/** A Zombie King placed with a castle stays forever and keeps to his throne room. */
	@GameTest(maxTicks = 100)
	public void castleKingStays(GameTestHelper helper) {
		ElementalMonster king = MonsterRegistry.type("zombie_king").spawn(helper.getLevel(), helper.absolutePos(new BlockPos(2, 1, 2)), EntitySpawnReason.STRUCTURE);
		ElementalMonster roamer = MonsterRegistry.type("zombie_king").spawn(helper.getLevel(), helper.absolutePos(new BlockPos(5, 1, 5)), EntitySpawnReason.NATURAL);
		if (king == null || roamer == null) {
			helper.fail("Could not spawn the kings");
			return;
		}
		if (!king.isPersistenceRequired() || !king.hasHome()) helper.fail("The castle's king may wander off or despawn");
		if (roamer.isPersistenceRequired() || roamer.hasHome()) helper.fail("A roaming king is tied to a castle");
		helper.succeed();
	}

	/** The crown, the horns and the bone helm go on your head and give armour. */
	@GameTest(maxTicks = 100)
	public void helmets(GameTestHelper helper) {
		for (var e : SpeciesRegistry.helmets().entrySet()) {
			ItemStack stack = new ItemStack(MonsterRegistry.ITEMS.get(e.getKey()));
			Equippable eq = stack.get(DataComponents.EQUIPPABLE);
			if (eq == null || eq.slot() != EquipmentSlot.HEAD) helper.fail(e.getKey() + " can't be worn on the head");
			double[] armor = {0};
			stack.forEachModifier(EquipmentSlot.HEAD, (attr, mod) -> {
				if (attr.equals(Attributes.ARMOR)) armor[0] += mod.amount();
			});
			if (armor[0] != e.getValue()) helper.fail(e.getKey() + " gives " + armor[0] + " armour, expected " + e.getValue());
		}
		if (SpeciesRegistry.helmets().size() != 3) helper.fail("Expected 3 helmets, found " + SpeciesRegistry.helmets().keySet());
		helper.succeed();
	}

	/** They hunt villagers (and players, through the same kind of goal). */
	@GameTest(environment = MIDNIGHT, maxTicks = 200)
	public void huntsVillagers(GameTestHelper helper) {
		ElementalMonster brute = helper.spawn(MonsterRegistry.type("demon_brute"), new BlockPos(1, 1, 1));
		Mob v = villager(helper, 5, 5);
		helper.succeedWhen(() -> {
			if (brute.getTarget() != v) helper.fail("The Demon Brute has not targeted the villager");
		});
	}
}
