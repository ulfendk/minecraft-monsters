package dk.ulfen.monsters.entity;

import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.ai.control.FlyingMoveControl;
import net.minecraft.world.entity.ai.goal.WaterAvoidingRandomFlyingGoal;
import net.minecraft.world.entity.ai.navigation.FlyingPathNavigation;
import net.minecraft.world.entity.ai.navigation.PathNavigation;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.pathfinder.PathType;

/** The Air Elemental: flies wherever it likes and hovers in place when it stops. */
public class FlyingElemental extends ElementalMonster {
	public FlyingElemental(EntityType<? extends ElementalMonster> type, Level level) {
		super(type, level);
		this.moveControl = new FlyingMoveControl<>(this, 20, true);
		this.setPathfindingMalus(PathType.WATER, -1.0F);
	}

	@Override
	protected PathNavigation createNavigation(Level level) {
		FlyingPathNavigation nav = new FlyingPathNavigation(this, level);
		nav.setCanOpenDoors(false);
		nav.setCanFloat(true);
		return nav;
	}

	@Override
	protected void addWanderGoals() {
		this.goalSelector.addGoal(8, new WaterAvoidingRandomFlyingGoal(this, 1.0));
	}
}
