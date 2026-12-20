import type { SquadCatSkin, SquadCatSkinId } from "../types/squad-cat-skins/squad-cat-skins-model.js";
import type { CreateSquadCatSkinFacadeParams, UpdateSquadCatSkinFacadeParams } from "../types/squad-cat-skins/squad-cat-skins-facade.js";
import type { CharacterImage, SaveCharacterImageParams } from "../types/character-images/character-images-service.js";

export default interface SquadCatSkinsFacade {
    /**
     * Returns available squad cat skins
     *
     * @returns Available skins
     */
    getAll(): Promise<SquadCatSkin[]>;

    /**
     * Creates a skin for an existing squad cat
     *
     * @param params.skin Cat identifier, name and attack percentage
     * @returns Created skin
     */
    create(params: CreateSquadCatSkinFacadeParams): Promise<SquadCatSkin>;

    /**
     * Updates a skin name and attack percentage
     *
     * @param params.id Skin identifier
     * @param params.data Fields to update
     * @returns Updated skin
     */
    update(params: UpdateSquadCatSkinFacadeParams): Promise<SquadCatSkin>;

    /**
     * Returns the image of an existing skin
     *
     * @param params.id Skin identifier
     * @returns Stored image
     */
    getImage(params: SquadCatSkinId): Promise<CharacterImage>;

    /**
     * Stores the image of an existing skin
     *
     * @param params.id Skin identifier
     * @param params.bytes Image bytes
     * @param params.contentType Image media type
     */
    saveImage(params: SaveCharacterImageParams): Promise<void>;

    /**
     * Deletes a skin and removes its image
     *
     * @param params.id Skin identifier
     * @returns Deleted identifier
     */
    delete(params: SquadCatSkinId): Promise<SquadCatSkinId>;
}
