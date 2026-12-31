import CharacterImagesSchema from "./character-images-schema.js";
import idSchema from "./common/id-schema.js";

/**
 * Forum attachment validation
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumImagesSchema {
    private static readonly ID_SCHEMA = idSchema.extend({ userId: idSchema.shape.id, imageId: idSchema.shape.id });

    /**
     * Returns the image route parameters schema
     *
     * @returns Post and image identifier schema
     */
    static getIdSchema(): typeof ForumImagesSchema.ID_SCHEMA {
        return ForumImagesSchema.ID_SCHEMA;
    }

    /**
     * Returns the forum image upload schema
     *
     * @returns Image upload schema
     */
    static getUploadSchema(): ReturnType<typeof CharacterImagesSchema.getUploadSchema> {
        return CharacterImagesSchema.getUploadSchema();
    }

    /**
     * Checks whether the declared image format is accepted
     *
     * @param contentType Declared media type
     * @returns Whether the format is supported
     */
    static supports(contentType?: string): boolean {
        return CharacterImagesSchema.supports(contentType);
    }
}
