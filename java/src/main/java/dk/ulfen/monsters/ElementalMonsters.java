package dk.ulfen.monsters;

import dk.ulfen.monsters.species.SpeciesRegistry;
import net.fabricmc.api.ModInitializer;

public class ElementalMonsters implements ModInitializer {
	public static final String MOD_ID = "monsters";

	@Override
	public void onInitialize() {
		SpeciesRegistry.load();
		MonsterRegistry.register();
	}
}
