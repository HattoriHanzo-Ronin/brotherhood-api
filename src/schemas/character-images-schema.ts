import { z } from "zod";
import { CHARACTER_IMAGE_MAX_BYTES, CHARACTER_IMAGE_TYPE } from "../config/character-images.js";
import { IMAGE_INPUT_TYPE } from "../config/image-conversion.js";
import type { CharacterImageType } from "../types/character-images/character-images-service.js";

const { jpeg, webp } = IMAGE_INPUT_TYPE;

/**
 * Character image validation
 *
 * @author HattoriHanzo-Ronin
 */
export default class CharacterImagesSchema {
    private static readonly WEBP_VP8_SIGNATURE = Buffer.from("9d012a", "hex");
    private static readonly PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");
    private static readonly JPEG_SIGNATURE = Buffer.from("ffd8ff", "hex");
    private static readonly TYPE_SCHEMA = z.enum(IMAGE_INPUT_TYPE);
    private static readonly IMAGE_SCHEMA = z.object({
        bytes: z.custom<Buffer>(Buffer.isBuffer, "Debe enviar los bytes de la imagen"),
        contentType: CharacterImagesSchema.TYPE_SCHEMA
    }).refine(({ bytes, contentType }) => {
        if (contentType === webp) {
            return CharacterImagesSchema.getContentType(bytes) === contentType;
        }

        const signature = contentType === jpeg ? CharacterImagesSchema.JPEG_SIGNATURE : CharacterImagesSchema.PNG_SIGNATURE;
        return bytes.length <= CHARACTER_IMAGE_MAX_BYTES && bytes.subarray(0, signature.length).equals(signature);
    }, { path: ["bytes"], message: "La imagen no coincide con su formato" });

    /**
     * Returns the schema for uploading a JPEG, PNG or WebP image
     *
     * @returns Image upload schema
     */
    static getUploadSchema(): typeof CharacterImagesSchema.IMAGE_SCHEMA {
        return CharacterImagesSchema.IMAGE_SCHEMA;
    }

    /**
     * Checks whether an upload media type is supported
     *
     * @param contentType Declared media type
     * @returns Whether the format is supported
     */
    static supports(contentType?: string): boolean {
        return Object.values(IMAGE_INPUT_TYPE).some((type) => type === contentType);
    }

    /**
     * Identifies a supported WebP container
     *
     * @param bytes Image bytes
     * @returns WebP media type when the container is supported
     */
    static getContentType(bytes: Buffer): CharacterImageType | undefined {
        return bytes.length <= CHARACTER_IMAGE_MAX_BYTES && CharacterImagesSchema.isWebp(bytes)
            ? CHARACTER_IMAGE_TYPE
            : undefined;
    }

    private static isWebp(bytes: Buffer): boolean {
        if (bytes.length < 20 || bytes.toString("latin1", 0, 4) !== "RIFF" ||
            bytes.readUInt32LE(4) !== bytes.length - 8 || bytes.toString("latin1", 8, 12) !== "WEBP") {
            return false;
        }

        const firstChunk = bytes.toString("latin1", 12, 16);
        const extended = firstChunk === "VP8X";
        if (extended ? bytes.readUInt32LE(16) !== 10 : firstChunk !== "VP8 " && firstChunk !== "VP8L") {
            return false;
        }

        let hasImage = false;
        for (let offset = 12; offset < bytes.length;) {
            const start = offset + 8;
            if (start > bytes.length) {
                return false;
            }

            const chunk = bytes.toString("latin1", offset, offset + 4);
            const size = bytes.readUInt32LE(offset + 4);
            const end = start + size;
            offset = end + (size % 2);
            if (offset > bytes.length || (end < offset && bytes[end] !== 0)) {
                return false;
            }

            hasImage ||= (chunk === "VP8 " && size > 10 &&
                bytes.subarray(start + 3, start + 6).equals(CharacterImagesSchema.WEBP_VP8_SIGNATURE)) ||
                (chunk === "VP8L" && size > 5 && bytes[start] === 0x2f) ||
                (extended && chunk === "ANMF" && size > 24);
        }

        return hasImage;
    }
}
