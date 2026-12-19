import type { ImageStorageId, SaveStoredImageParams } from "../../types/utils/image-storage.js";

export default interface ImageStorage {
    /**
     * Returns stored image bytes
     *
     * @param params.id Canonical entity identifier
     * @returns Image bytes or null when no image is available
     */
    get(params: ImageStorageId): Promise<Buffer | null>;

    /**
     * Stores image bytes, replacing the previous image atomically
     *
     * @param params.id Canonical entity identifier
     * @param params.bytes Image bytes
     */
    save(params: SaveStoredImageParams): Promise<void>;

    /**
     * Removes an image if it exists
     *
     * @param params.id Canonical entity identifier
     */
    delete(params: ImageStorageId): Promise<void>;
}
