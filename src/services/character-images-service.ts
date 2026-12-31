import type { CharacterImageId, CharacterImage, SaveCharacterImageParams } from "../types/character-images/character-images-service.js";

export default interface CharacterImagesService {
    /**
     * Returns the image stored for a character
     *
     * @param params.id Character identifier
     * @returns Stored image
     */
    get(params: CharacterImageId): Promise<CharacterImage>;

    /**
     * Stores an upload as WebP, replacing the previous image
     *
     * @param params.id Character identifier
     * @param params.bytes Image bytes
     * @param params.contentType Image media type
     */
    save(params: SaveCharacterImageParams): Promise<void>;

    /**
     * Removes the stored image if one exists
     *
     * @param params.id Character identifier
     */
    delete(params: CharacterImageId): Promise<void>;
}
