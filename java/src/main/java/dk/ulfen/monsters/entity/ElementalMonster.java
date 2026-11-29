package dk.ulfen.monsters.entity;

import java.util.List;

import com.geckolib.animatable.GeoEntity;
import com.geckolib.animatable.instance.AnimatableInstanceCache;
import com.geckolib.animatable.manager.AnimatableManager;
import com.geckolib.animation.AnimationController;
import com.geckolib.animation.RawAnimation;
import com.geckolib.animation.object.PlayState;
import com.geckolib.constant.DataTickets;
import com.geckolib.util.GeckoLibUtil;

import dk.ulfen.monsters.ElementalMonsters;
import dk.ulfen.monsters.species.Species;
import dk.ulfen.monsters.species.SpeciesRegistry;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.particles.SimpleParticleType;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.DifficultyInstance;
import net.minecraft.world.entity.EntitySpawnReason;
import net.minecraft.world.entity.SpawnGroupData;
import net.minecraft.world.level.ServerLevelAccessor;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EntityTypes;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.FloatGoal;
import net.minecraft.world.entity.ai.goal.LookAtPlayerGoal;
import net.minecraft.world.entity.ai.goal.MeleeAttackGoal;
import net.minecraft.world.entity.ai.goal.RandomLookAroundGoal;
import net.minecraft.world.entity.ai.goal.RangedAttackGoal;
import net.minecraft.world.entity.ai.goal.WaterAvoidingRandomStrollGoal;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.animal.golem.IronGolem;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.monster.RangedAttackMob;
import net.minecraft.world.entity.monster.zombie.Zombie;
import net.minecraft.world.entity.npc.villager.AbstractVillager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.ProjectileUtil;
import net.minecraft.world.entity.projectile.arrow.AbstractArrow;
import net.minecraft.world.entity.projectile.hurtingprojectile.SmallFireball;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.pathfinder.PathType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;
import org.jspecify.annotations.Nullable;

/**
 * A four block tall elemental monster, demon or giant Overworld monster. Everything that differs between
 * them (stats, immunities, movement, power) comes from its {@link Species}, the
 * same data as the Bedrock add-on. Swimmers and flyers are subclasses that
 * change the movement only.
 */
public class ElementalMonster extends Monster implements GeoEntity, RangedAttackMob {
	/** Ticks between the Demon Brute rearing up and the roar's blast. */
	private static final int ROAR_WINDUP = 6;

	private final AnimatableInstanceCache geoCache = GeckoLibUtil.createInstanceCache(this);
	private @Nullable Species species;
	private int roarCooldown;
	private int roarBlast = -1;
	private int burstLeft;
	private int burstDelay;
	private @Nullable LivingEntity burstTarget;
	private int teleportCooldown;
	private int summonCooldown;
	private int fuse;
	private int blastCooldown;

	public ElementalMonster(EntityType<? extends ElementalMonster> type, Level level) {
		super(type, level);
		Species.Traits t = species().traits();
		if (t.fireImmune()) {
			this.setPathfindingMalus(PathType.FIRE, 0.0F);
			this.setPathfindingMalus(PathType.FIRE_IN_NEIGHBOR, 0.0F);
		}
		if (t.lava()) this.setPathfindingMalus(PathType.LAVA, 0.0F);
		this.teleportCooldown = 100;
	}

	/** Looked up from the entity type, so it is available while the goals are registered. */
	public Species species() {
		if (species == null) species = SpeciesRegistry.of(this.getType());
		return species;
	}

	public static AttributeSupplier.Builder createAttributes(Species s) {
		AttributeSupplier.Builder b = Monster.createMonsterAttributes()
			.add(Attributes.MAX_HEALTH, s.health())
			.add(Attributes.MOVEMENT_SPEED, s.speed())
			.add(Attributes.ATTACK_DAMAGE, s.attack())
			.add(Attributes.FOLLOW_RANGE, s.followRange())
			.add(Attributes.KNOCKBACK_RESISTANCE, s.knockbackResistance())
			.add(Attributes.STEP_HEIGHT, 1.0);
		if (s.traits().flies()) b.add(Attributes.FLYING_SPEED, s.flySpeed());
		return b;
	}

	// ---------------------------------------------------------------- goals

	@Override
	protected void registerGoals() {
		Species s = species();
		if (!s.traits().swims() && !s.traits().flies()) this.goalSelector.addGoal(0, new FloatGoal(this));
		Species.Ranged f = ranged();
		if (f != null) {
			this.goalSelector.addGoal(3, new RangedAttackGoal(this, 1.0, Math.round(f.interval().get(0) * 20), Math.round(f.interval().get(1) * 20), f.range()));
		} else {
			this.goalSelector.addGoal(3, new MeleeAttackGoal(this, 1.25, true));
		}
		addWanderGoals();
		this.goalSelector.addGoal(9, new LookAtPlayerGoal(this, Player.class, 12.0F));
		this.goalSelector.addGoal(10, new RandomLookAroundGoal(this));

		this.targetSelector.addGoal(1, new HurtByTargetGoal(this).setAlertOthers());
		this.targetSelector.addGoal(2, new NearestAttackableTargetGoal<>(this, Player.class, true));
		this.targetSelector.addGoal(3, new NearestAttackableTargetGoal<>(this, AbstractVillager.class, false));
		this.targetSelector.addGoal(3, new NearestAttackableTargetGoal<>(this, IronGolem.class, true));
	}

	/** Walkers stroll; swimmers and flyers override this. */
	protected void addWanderGoals() {
		this.goalSelector.addGoal(8, new WaterAvoidingRandomStrollGoal(this, 0.9));
	}

	// ---------------------------------------------------------------- powers

	/** Living things near this monster that its blows and roars can hurt (not other monsters of this mod). */
	private List<LivingEntity> victimsAround(double radius) {
		return this.level().getEntitiesOfClass(LivingEntity.class, this.getBoundingBox().inflate(radius), e ->
			e != this && e.isAlive() && !(e instanceof ElementalMonster) && !(e instanceof Player p && (p.isCreative() || p.isSpectator()))
				&& e.distanceTo(this) <= radius + this.getBbWidth());
	}

	private static void shove(LivingEntity e, Vec3 from, double horizontal, double vertical) {
		Vec3 d = new Vec3(e.getX() - from.x, 0, e.getZ() - from.z);
		d = d.lengthSqr() < 1.0E-4 ? new Vec3(1, 0, 0) : d.normalize();
		e.push(d.x * horizontal, vertical, d.z * horizontal);
		e.needsSync = true;
	}

	@Override
	public boolean doHurtTarget(ServerLevel level, Entity target) {
		triggerAnim("action", "attack");
		boolean hit = super.doHurtTarget(level, target);
		if (hit && target instanceof LivingEntity victim) onHit(level, victim);
		return hit;
	}

	/** What a landed blow does besides damage. */
	protected void onHit(ServerLevel level, LivingEntity target) {
		Species s = species();
		switch (s.power()) {
			// Lava Fiend: sets you on fire.
			case "burn" -> target.igniteForSeconds(s.burnSeconds());
			// Earth Titan: the ground shakes, everyone close by is hurt and slowed.
			case "slam" -> {
				Species.Slam slam = s.slam();
				level.sendParticles(ParticleTypes.EXPLOSION, getX(), getY() + 0.2, getZ(), 4, 1.5, 0.1, 1.5, 0.0);
				level.playSound(null, this, SoundEvents.IRON_GOLEM_ATTACK, SoundSource.HOSTILE, 2.0F, 0.5F);
				for (LivingEntity e : victimsAround(slam.radius())) {
					if (e != target) e.hurtServer(level, damageSources().mobAttack(this), slam.damage());
					e.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, slam.slowSeconds() * 20, 1), this);
					shove(e, position(), 0.4, 0.35);
				}
			}
			// Water Elemental: soaked, slow and weak, and no longer burning.
			case "drench" -> {
				Species.Drench d = s.drench();
				target.addEffect(new MobEffectInstance(MobEffects.SLOWNESS, d.slowSeconds() * 20, 1), this);
				target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, d.weaknessSeconds() * 20, 0), this);
				target.clearFire();
				level.sendParticles(ParticleTypes.SPLASH, target.getX(), target.getY(1.0) - 0.5, target.getZ(), 20, 0.4, 0.5, 0.4, 0.1);
			}
			// Air Elemental: thrown high into the air.
			case "gust" -> {
				Species.Gust g = s.gust();
				shove(target, position(), g.horizontal(), g.vertical());
				level.sendParticles(ParticleTypes.GUST, target.getX(), target.getY() + 1, target.getZ(), 1, 0, 0, 0, 0);
				level.playSound(null, target, SoundEvents.BREEZE_WHIRL, SoundSource.HOSTILE, 1.5F, 0.7F);
			}
			default -> {}
		}
	}

	/** Fireballs or arrows, if this monster shoots. */
	private Species.@Nullable Ranged ranged() {
		return species().fireball() != null ? species().fireball() : species().volley();
	}

	/** Fire Elemental and Skeletal Mutant: starts a burst of shots (fired one at a time in aiStep). */
	@Override
	public void performRangedAttack(LivingEntity target, float power) {
		Species.Ranged f = ranged();
		if (f == null) return;
		this.burstTarget = target;
		this.burstLeft = f.burst();
		this.burstDelay = 0;
	}

	private void shootFireball(ServerLevel level, LivingEntity target) {
		double y = getY() + getBbHeight() * 0.6;
		Vec3 dir = new Vec3(target.getX() - getX(), target.getY(0.5) - y, target.getZ() - getZ()).normalize();
		SmallFireball ball = new SmallFireball(level, this, dir);
		ball.setPos(getX() + dir.x, y, getZ() + dir.z);
		level.addFreshEntity(ball);
		level.playSound(null, this, SoundEvents.BLAZE_SHOOT, SoundSource.HOSTILE, 1.0F, 0.8F);
		triggerAnim("action", "attack");
	}

	/** Skeletal Mutant: an arrow from its bow of bone. */
	private void shootArrow(ServerLevel level, LivingEntity target) {
		ItemStack bow = new ItemStack(Items.BOW);
		AbstractArrow arrow = ProjectileUtil.getMobArrow(this, new ItemStack(Items.ARROW), 1.0F, bow);
		arrow.setPos(getX(), getY() + getBbHeight() * 0.6, getZ());
		double dx = target.getX() - getX(), dz = target.getZ() - getZ();
		double dy = target.getY(0.3333) - arrow.getY();
		arrow.shoot(dx, dy + Math.sqrt(dx * dx + dz * dz) * 0.2, dz, 2.0F, 6.0F);
		level.addFreshEntity(arrow);
		level.playSound(null, this, SoundEvents.SKELETON_SHOOT, SoundSource.HOSTILE, 1.5F, 0.6F);
		triggerAnim("action", "attack");
	}

	/** Zombie King: raises its arms and calls zombies up out of the ground around it. */
	private void tickSummon(ServerLevel level) {
		Species.Summon s = species().summon();
		if (s == null) return;
		if (this.summonCooldown > 0) {
			this.summonCooldown--;
			return;
		}
		List<ServerPlayer> players = playersWithin(level, s.radius());
		if (players.isEmpty()) return;
		int subjects = level.getEntitiesOfClass(Zombie.class, getBoundingBox().inflate(s.radius() * 2)).size();
		int n = Math.min(s.count(), s.max() - subjects);
		if (n <= 0) return;
		this.summonCooldown = s.cooldown() * 20;
		summonSubjects(level, n, players.get(0));
		for (ServerPlayer p : players) p.sendOverlayMessage(Component.translatable(ElementalMonsters.MOD_ID + ".summon"));
	}

	/** Calls up `n` zombies in a ring around the king, all after `target`. Returns how many came. */
	public int summonSubjects(ServerLevel level, int n, @Nullable LivingEntity target) {
		triggerAnim("action", "summon");
		level.playSound(null, this, SoundEvents.EVOKER_PREPARE_SUMMON, SoundSource.HOSTILE, 2.0F, 0.5F);
		int came = 0;
		for (int k = 0; k < n; k++) {
			double angle = k * Math.PI * 2 / n + this.random.nextDouble();
			BlockPos pos = BlockPos.containing(getX() + Math.cos(angle) * 2.5, getY(), getZ() + Math.sin(angle) * 2.5);
			Zombie z = EntityTypes.ZOMBIE.spawn(level, pos, EntitySpawnReason.MOB_SUMMONED);
			if (z == null) continue;
			came++;
			if (target != null) z.setTarget(target);
			level.sendParticles(ParticleTypes.LARGE_SMOKE, z.getX(), z.getY() + 0.5, z.getZ(), 10, 0.3, 0.5, 0.3, 0.02);
		}
		return came;
	}

	/** Mutant Creeper: hisses and swells when a player comes close, then blows without dying. Breaks blocks unless mobGriefing is off. */
	private void tickBlast(ServerLevel level) {
		Species.Blast b = species().blast();
		if (b == null) return;
		if (this.fuse > 0) {
			if (--this.fuse == 0) {
				level.explode(this, getX(), getY() + 1, getZ(), b.power(), Level.ExplosionInteraction.MOB);
				this.blastCooldown = b.cooldown() * 20;
			}
			return;
		}
		if (this.blastCooldown > 0) {
			this.blastCooldown--;
			return;
		}
		LivingEntity target = getTarget();
		boolean close = target != null && target.isAlive() && distanceTo(target) <= b.trigger();
		if (close || !playersWithin(level, b.trigger()).isEmpty()) startFuse();
	}

	/** Starts the Mutant Creeper's fuse. */
	public void startFuse() {
		Species.Blast b = species().blast();
		if (b == null || this.fuse > 0) return;
		this.fuse = b.fuseTicks();
		triggerAnim("action", "swell");
		this.playSound(SoundEvents.CREEPER_PRIMED, 2.0F, 0.5F);
	}

	private List<ServerPlayer> playersWithin(ServerLevel level, double radius) {
		return level.players().stream()
			.filter(p -> !p.isCreative() && !p.isSpectator() && p.distanceTo(this) <= radius).toList();
	}

	/** Demon Brute: rears up and roars at players close by, then the blast throws everyone back. */
	private void tickRoar(ServerLevel level) {
		Species.Roar r = species().roar();
		if (r == null) return;
		if (this.roarCooldown > 0) this.roarCooldown--;
		if (this.roarBlast > 0 && --this.roarBlast == 0) {
			this.roarBlast = -1;
			level.sendParticles(ParticleTypes.POOF, getX(), getY() + 1.5, getZ(), 30, r.radius() / 3, 0.6, r.radius() / 3, 0.05);
			for (LivingEntity e : victimsAround(r.radius())) {
				e.hurtServer(level, damageSources().mobAttack(this), r.damage());
				shove(e, position(), r.strength(), r.lift());
			}
		}
		if (this.roarCooldown > 0 || this.roarBlast > 0) return;
		List<ServerPlayer> players = playersWithin(level, r.radius());
		if (players.isEmpty()) return;
		this.roarCooldown = r.cooldown() * 20;
		this.roarBlast = ROAR_WINDUP;
		this.getNavigation().stop();
		triggerAnim("action", "roar");
		level.playSound(null, this, SoundEvents.RAVAGER_ROAR, SoundSource.HOSTILE, 3.0F, 0.6F);
		for (ServerPlayer p : players) p.sendOverlayMessage(Component.translatable(ElementalMonsters.MOD_ID + ".roar"));
	}

	/** Demon Imp: now and then blinks towards its target, or somewhere nearby. */
	private void tickTeleport() {
		Species.Teleport t = species().teleport();
		if (t == null || --this.teleportCooldown > 0) return;
		this.teleportCooldown = t.randomEvery() * 20 / 2 + this.random.nextInt(t.randomEvery() * 20);
		LivingEntity target = getTarget();
		if (target != null && target.distanceTo(this) > 8 && target.distanceTo(this) < t.range() * 2) {
			blinkTo(target.getX() + (this.random.nextDouble() - 0.5) * 8, target.getY(), target.getZ() + (this.random.nextDouble() - 0.5) * 8);
		} else if (target == null) {
			blinkTo(getX() + (this.random.nextDouble() - 0.5) * 16, getY() + this.random.nextInt(8) - 4, getZ() + (this.random.nextDouble() - 0.5) * 16);
		}
	}

	/** Struck, the imp may vanish and reappear behind whoever hit it. */
	private void blinkBehind(LivingEntity attacker) {
		Vec3 look = attacker.getViewVector(1.0F).multiply(1, 0, 1);
		look = look.lengthSqr() < 1.0E-4 ? new Vec3(0, 0, 1) : look.normalize();
		if (blinkTo(attacker.getX() - look.x * 2.5, attacker.getY(), attacker.getZ() - look.z * 2.5)) this.lookAt(attacker, 180, 180);
	}

	public boolean blinkTo(double x, double y, double z) {
		double fromX = getX(), fromY = getY(), fromZ = getZ();
		boolean moved = this.randomTeleport(x, y, z, true, BlockTags.ENDERMAN_DOES_NOT_TELEPORT_TO);
		if (moved && this.level() instanceof ServerLevel level) {
			level.playSound(null, fromX, fromY, fromZ, SoundEvents.ENDERMAN_TELEPORT, SoundSource.HOSTILE, 1.0F, 0.8F);
			level.sendParticles(ParticleTypes.PORTAL, fromX, fromY + 2, fromZ, 40, 0.5, 1.5, 0.5, 0.2);
			this.playSound(SoundEvents.ENDERMAN_TELEPORT, 1.0F, 0.8F);
		}
		return moved;
	}

	@Override
	public void aiStep() {
		super.aiStep();
		if (this.level() instanceof ServerLevel level) {
			if (this.burstLeft > 0 && --this.burstDelay <= 0) {
				if (this.burstTarget != null && this.burstTarget.isAlive()) {
					if (species().fireball() != null) shootFireball(level, this.burstTarget);
					else shootArrow(level, this.burstTarget);
				}
				this.burstLeft--;
				this.burstDelay = 6;
			}
			tickRoar(level);
			tickSummon(level);
			tickBlast(level);
			tickTeleport();
		} else {
			ambientParticles();
		}
	}

	private void ambientParticles() {
		SimpleParticleType type = switch (species().particle() == null ? "" : species().particle()) {
			case "lava" -> ParticleTypes.LAVA;
			case "flame" -> ParticleTypes.FLAME;
			case "smoke" -> ParticleTypes.LARGE_SMOKE;
			case "water" -> ParticleTypes.FALLING_WATER;
			case "cloud" -> ParticleTypes.CLOUD;
			case "portal" -> ParticleTypes.PORTAL;
			default -> null;
		};
		if (type == null || this.random.nextInt(type == ParticleTypes.LAVA ? 8 : 3) != 0) return;
		this.level().addParticle(type,
			getX() + (this.random.nextDouble() - 0.5) * getBbWidth(), getY() + 0.5 + this.random.nextDouble() * (getBbHeight() - 0.5), getZ() + (this.random.nextDouble() - 0.5) * getBbWidth(),
			0, type == ParticleTypes.FLAME || type == ParticleTypes.CLOUD ? 0.03 : 0, 0);
	}

	// ---------------------------------------------------------------- damage

	@Override
	public boolean hurtServer(ServerLevel level, DamageSource source, float damage) {
		// Mutant Creeper: explosions (its own included) can't hurt it.
		if (species().traits().blastProof() && source.is(DamageTypeTags.IS_EXPLOSION)) return false;
		// Rock Golem: stone takes half of everything.
		boolean hurt = super.hurtServer(level, source, damage * species().armor());
		if (hurt && species().teleport() != null && source.getEntity() instanceof LivingEntity attacker && this.random.nextFloat() < 0.35F) {
			blinkBehind(attacker);
		}
		return hurt;
	}

	@Override
	public boolean causeFallDamage(double fallDistance, float damageModifier, DamageSource source) {
		return !species().traits().noFall() && super.causeFallDamage(fallDistance, damageModifier, source);
	}

	/** Fire Elemental: hurt by water and rain, like the blaze. */
	@Override
	public boolean isSensitiveToWater() {
		return species().traits().waterSensitive();
	}

	/**
	 * Zombie King: the one that comes with its castle stays forever and keeps close
	 * to its throne room (the same as on Bedrock, where it is "enthroned").
	 */
	@Override
	public @Nullable SpawnGroupData finalizeSpawn(ServerLevelAccessor level, DifficultyInstance difficulty, EntitySpawnReason reason, @Nullable SpawnGroupData data) {
		if (reason == EntitySpawnReason.STRUCTURE && species().castle()) {
			this.setPersistenceRequired();
			this.setHomeTo(this.blockPosition(), species().homeRadius());
		}
		return super.finalizeSpawn(level, difficulty, reason, data);
	}

	@Override
	protected int getBaseExperienceReward(ServerLevel level) {
		return species().xp();
	}

	// ---------------------------------------------------------------- sounds

	private static SoundEvent sound(String id) {
		return BuiltInRegistries.SOUND_EVENT.getValue(Identifier.parse(id));
	}

	@Override
	protected @Nullable SoundEvent getAmbientSound() {
		return sound(species().sounds().ambient());
	}

	@Override
	protected SoundEvent getHurtSound(DamageSource source) {
		return sound(species().sounds().hurt());
	}

	@Override
	protected SoundEvent getDeathSound() {
		return sound(species().sounds().death());
	}

	@Override
	protected void playStepSound(BlockPos pos, BlockState state) {
		this.playSound(sound(species().sounds().step()), 0.6F, 0.6F);
	}

	@Override
	public int getAmbientSoundInterval() {
		return species().sounds().interval() * 20;
	}

	@Override
	public float getVoicePitch() {
		Species.Sounds s = species().sounds();
		return s.pitchMin() + this.random.nextFloat() * (s.pitchMax() - s.pitchMin());
	}

	// ---------------------------------------------------------------- GeckoLib

	/** Animation id in this monster's animation file, e.g. animation.monsters.rock_golem.walk. */
	public String animation(String name) {
		return "animation." + ElementalMonsters.MOD_ID + "." + species().id() + "." + name;
	}

	@Override
	public void registerControllers(AnimatableManager.ControllerRegistrar controllers) {
		controllers.add(new AnimationController<ElementalMonster>("move", 4, state -> {
			ElementalMonster m = state.animatable();
			Vec3 v = state.getDataOrDefault(DataTickets.VELOCITY, Vec3.ZERO);
			double speed = Math.sqrt(v.x * v.x + v.z * v.z) * 20;
			String anim = speed > 4 ? "run" : speed > 0.4 ? "walk" : "idle";
			return state.setAndContinue(RawAnimation.begin().thenLoop(m.animation(anim)));
		}));
		AnimationController<ElementalMonster> action = new AnimationController<>("action", 2, state -> PlayState.STOP);
		action.triggerableAnim("attack", RawAnimation.begin().thenPlay(animation("attack")));
		for (String extra : List.of("roar", "summon", "swell")) {
			if (species().hasAnimation(extra)) action.triggerableAnim(extra, RawAnimation.begin().thenPlay(animation(extra)));
		}
		controllers.add(action);
	}

	@Override
	public AnimatableInstanceCache getAnimatableInstanceCache() {
		return this.geoCache;
	}
}
