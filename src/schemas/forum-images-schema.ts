import { z } from "zod";
import { FORUM_IMAGE_INPUT_TYPE, FORUM_IMAGE_MAX_BYTES } from "../config/forum-images.js";
import CharacterImagesSchema from "./character-images-schema.js";
import idSchema from "./common/id-schema.js";

const { jpeg, png, webp } = FORUM_IMAGE_INPUT_TYPE;

/**
 * Forum attachment validation
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumImagesSchema {
    private static readonly PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
    private static readonly JPEG_SIGNATURE = Buffer.from("ffd8ff", "hex");
    private static readonly ID_SCHEMA = idSchema.extend({ userId: idSchema.shape.id, imageId: idSchema.shape.id });
    private static readonly UPLOAD_SCHEMA = z.object({
        bytes: z.custom<Buffer>(Buffer.isBuffer, "Debe enviar los bytes de la imagen"),
        contentType: z.enum(FORUM_IMAGE_INPUT_TYPE)
    }).refine(({ bytes, contentType }) => {
        if (contentType === webp) {
            return CharacterImagesSchema.getContentType(bytes) === webp;
        }

        const signature = contentType === jpeg ? ForumImagesSchema.JPEG_SIGNATURE : ForumImagesSchema.PNG_SIGNATURE;
        return bytes.length <= FORUM_IMAGE_MAX_BYTES && bytes.subarray(0, signature.length).equals(signature);
    }, { path: ["bytes"], message: "La imagen no coincide con su formato" });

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
    static getUploadSchema(): typeof ForumImagesSchema.UPLOAD_SCHEMA {
        return ForumImagesSchema.UPLOAD_SCHEMA;
    }

    /**
     * Checks whether the declared image format is accepted
     *
     * @param contentType Declared media type
     * @returns Whether the format is supported
     */
    static supports(contentType?: string): boolean {
        return contentType === jpeg || contentType === png || contentType === webp;
    }
}
