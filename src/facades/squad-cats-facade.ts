import type { SquadCatId } from "../types/squad-cats/squad-cats-model.js";
import type { SquadCatResponse, CreateSquadCatFacadeParams, UpdateSquadCatFacadeParams } from "../types/squad-cats/squad-cats-facade.js";
import type { CharacterImage, SaveCharacterImageParams } from "../types/character-images/character-images-service.js";

export default interface SquadCatsFacade {
    /**
     * Returns squad cats with their skills and skins
     *
     * @returns Squad cats with skills and skins ordered by name
     */
    getAll(): Promise<SquadCatResponse[]>;

    /**
     * Creates a squad cat and its skills in one transaction
     *
     * @param params.cat Cat data with its complete skill list
     * @returns Created cat with skills and an empty skin list
     */
    create(params: CreateSquadCatFacadeParams): Promise<SquadCatResponse>;

    /**
     * Updates a cat and optionally replaces its skills in one transaction
     *
     * @param params.id Cat identifier
     * @param params.data Fields to update and optional complete skill list
     * @returns Updated cat with skills and skins
     */
    update(params: UpdateSquadCatFacadeParams): Promise<SquadCatResponse>;

    /**
     * Returns the image of an existing cat
     *
     * @param params.id Cat identifier
     * @returns Stored image
     */
    getImage(params: SquadCatId): Promise<CharacterImage>;

    /**
     * Stores the image of an existing cat
     *
     * @param params.id Cat identifier
     * @param params.bytes Image bytes
     * @param params.contentType Image media type
     */
    saveImage(params: SaveCharacterImageParams): Promise<void>;

    /**
     * Deletes a cat, its skills, skins and stored images
     *
     * @param params.id Cat identifier
     * @returns Deleted identifier
     */
    delete(params: SquadCatId): Promise<SquadCatId>;
}
