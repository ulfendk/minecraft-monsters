package dk.ulfen.monsters.client;

import dk.ulfen.monsters.MonsterRegistry;
import net.fabricmc.api.ClientModInitializer;
import net.minecraft.client.renderer.entity.EntityRenderers;

public class ElementalMonstersClient implements ClientModInitializer {
	@Override
	public void onInitializeClient() {
		MonsterRegistry.TYPES.forEach((id, type) -> EntityRenderers.register(type, ctx -> new MonsterRenderer(ctx, id)));
	}
}
