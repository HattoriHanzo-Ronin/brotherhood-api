import type SquadCatSkinsFacade from "../squad-cat-skins-facade.js";
import type { SquadCatSkinsFacadeDependencies } from "../../types/squad-cat-skins/default-squad-cat-skins-facade.js";
import type { SquadCatSkinId } from "../../types/squad-cat-skins/squad-cat-skins-model.js";
import type { CreateSquadCatSkinFacadeParams, UpdateSquadCatSkinFacadeParams } from "../../types/squad-cat-skins/squad-cat-skins-facade.js";
import type { SaveCharacterImageParams } from "../../types/character-images/character-images-service.js";
import LOG_EVENT from "../../config/log-events.js";
import Logger from "../../utils/logger/logger.js";

/**
 * Default squad cat skins facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatSkinsFacade<Transaction> implements SquadCatSkinsFacade {
    private static readonly LOGGER = Logger.getLogger(DefaultSquadCatSkinsFacade);

    constructor(private readonly dependencies: SquadCatSkinsFacadeDependencies<Transaction>) {}

    getAll() {
        return this.dependencies.readSnapshot((clientTx) => this.dependencies.squadCatSkinsService.getAll({ clientTx }));
    }

    create({ skin }: CreateSquadCatSkinFacadeParams) {
        const { squadCatSkinsService, squadCatsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const cat = await squadCatsService.getById({ id: skin.cat_id, clientTx, lock: true });
            return squadCatSkinsService.create({ clientTx, skin: { ...skin, cat_id: cat.id } });
        });
    }

    update({ id, data }: UpdateSquadCatSkinFacadeParams) {
        const { squadCatSkinsService, tx } = this.dependencies;
        return tx((clientTx) => squadCatSkinsService.update({ id, clientTx, data }));
    }

    getImage({ id }: SquadCatSkinId) {
        const { squadCatSkinsService, squadCatSkinImagesService, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            const skin = await squadCatSkinsService.getById({ id, clientTx });
            return squadCatSkinImagesService.get(skin);
        });
    }

    saveImage({ id, bytes, contentType }: SaveCharacterImageParams) {
        const { squadCatSkinsService, squadCatSkinImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const skin = await squadCatSkinsService.getById({ id, clientTx, lock: true });
            await squadCatSkinImagesService.save({ id: skin.id, bytes, contentType });
        });
    }

    async delete({ id }: SquadCatSkinId) {
        const { squadCatSkinsService, squadCatSkinImagesService, tx } = this.dependencies;
        const deleted = await tx((clientTx) => squadCatSkinsService.delete({ id, clientTx }));
        try {
            await squadCatSkinImagesService.delete(deleted);
        } catch (error) {
            DefaultSquadCatSkinsFacade.LOGGER.error({
                event: LOG_EVENT.characterImageCleanupFailed, message: "Failed to remove the image of a deleted squad cat skin",
                context: `Skin: ${deleted.id}`, error
            });
        }

        return deleted;
    }
}
