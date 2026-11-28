package dk.ulfen.monsters.test;

import dk.ulfen.monsters.species.Species;
import dk.ulfen.monsters.species.SpeciesRegistry;
import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;

/**
 * Starts a real client and screenshots all the monsters in a row
 * (run with `./gradlew runClientGameTest`; images land in build/run/clientGameTest/screenshots).
 */
public class MonsterClientGameTest implements FabricClientGameTest {
	@Override
	public void runTest(ClientGameTestContext context) {
		try (TestSingleplayerContext world = context.worldBuilder().create()) {
			world.getServer().runCommand("gamerule doDaylightCycle false");
			world.getServer().runCommand("gamerule doMobSpawning false");
			world.getServer().runCommand("weather clear");
			world.getServer().runCommand("time set noon");
			context.waitTicks(20);
			int x = -14;
			for (Species s : SpeciesRegistry.all()) {
				world.getServer().runCommand("summon monsters:" + s.id() + " " + x + " -60 0 {NoAI:1b,Rotation:[160f,0f]}");
				x += 4;
			}
			world.getServer().runCommand("tp @p 0 -57 -22 0 5");
			context.waitTicks(60);
			context.takeScreenshot("monsters_lineup");
		}
	}
}
