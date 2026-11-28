package dk.ulfen.monsters.entity;

import net.minecraft.util.Mth;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.control.MoveControl;
import net.minecraft.world.entity.ai.goal.RandomStrollGoal;
import net.minecraft.world.entity.ai.goal.RandomSwimmingGoal;
import net.minecraft.world.entity.ai.navigation.AmphibiousPathNavigation;
import net.minecraft.world.entity.ai.navigation.PathNavigation;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.pathfinder.PathType;
import net.minecraft.world.phys.Vec3;

/**
 * The Water Elemental: walks on land and on the sea floor, and swims fast in
 * open water (the drowned's way of swimming, with the species' swim speed).
 */
public class SwimmingElemental extends ElementalMonster {
	public SwimmingElemental(EntityType<? extends ElementalMonster> type, Level level) {
		super(type, level);
		this.moveControl = new SwimControl(this);
		this.setPathfindingMalus(PathType.WATER, 0.0F);
	}

	@Override
	protected PathNavigation createNavigation(Level level) {
		return new AmphibiousPathNavigation(this, level);
	}

	@Override
	protected void addWanderGoals() {
		this.goalSelector.addGoal(7, new RandomSwimmingGoal(this, 1.0, 40));
		this.goalSelector.addGoal(8, new RandomStrollGoal(this, 0.9));
	}

	@Override
	public boolean canBreatheUnderwater() {
		return true;
	}

	@Override
	public void travel(Vec3 input) {
		if (this.isInWater()) {
			this.moveRelative(0.02F, input);
			this.move(MoverType.SELF, this.getDeltaMovement());
			this.setDeltaMovement(this.getDeltaMovement().scale(0.9));
		} else {
			super.travel(input);
		}
	}

	/** Steers through water towards the navigation's next point; walks normally on land. */
	static class SwimControl extends MoveControl<SwimmingElemental> {
		SwimControl(SwimmingElemental mob) {
			super(mob);
		}

		@Override
		public void tick() {
			if (!this.mob.isInWater()) {
				super.tick();
				return;
			}
			LivingEntity target = this.mob.getTarget();
			if (target != null && target.getY() > this.mob.getY()) this.mob.setDeltaMovement(this.mob.getDeltaMovement().add(0, 0.004, 0));
			if (this.operation != MoveControl.Operation.MOVE_TO || this.mob.getNavigation().isDone()) {
				this.mob.setSpeed(0.0F);
				return;
			}
			double dx = this.wantedX - this.mob.getX();
			double dy = this.wantedY - this.mob.getY();
			double dz = this.wantedZ - this.mob.getZ();
			double d = Math.sqrt(dx * dx + dy * dy + dz * dz);
			if (d < 1.0E-4) return;
			float yaw = (float) (Mth.atan2(dz, dx) * 180.0 / Math.PI) - 90.0F;
			this.mob.setYRot(this.rotlerp(this.mob.getYRot(), yaw, 90.0F));
			this.mob.yBodyRot = this.mob.getYRot();
			double swim = this.mob.species().swimSpeed() * 10 * this.speedModifier;
			float speed = Mth.lerp(0.125F, this.mob.getSpeed(), (float) (swim * this.mob.getAttributeValue(Attributes.MOVEMENT_SPEED) / this.mob.species().speed()));
			this.mob.setSpeed(speed);
			this.mob.setDeltaMovement(this.mob.getDeltaMovement().add(speed * dx / d * 0.02, speed * dy / d * 0.04, speed * dz / d * 0.02));
		}
	}
}
