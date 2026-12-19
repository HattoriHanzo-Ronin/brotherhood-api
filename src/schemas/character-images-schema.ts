import { z } from "zod";
import { CHARACTER_IMAGE_MAX_BYTES, CHARACTER_IMAGE_TYPE } from "../config/character-images.js";
import type { CharacterImageType } from "../types/character-images/character-images-service.js";

/**
 * Character image validation
 *
 * @author HattoriHanzo-Ronin
 */
export default class CharacterImagesSchema {
    private static readonly WEBP_VP8_SIGNATURE = Buffer.from("9d012a", "hex");
    private static readonly TYPE_SCHEMA = z.literal(CHARACTER_IMAGE_TYPE);
    private static readonly IMAGE_SCHEMA = z.object({
        bytes: z.custom<Buffer>(Buffer.isBuffer, "Debe enviar los bytes de la imagen"),
        contentType: CharacterImagesSchema.TYPE_SCHEMA
    }).refine(
        ({ bytes, contentType }) => CharacterImagesSchema.getContentType(bytes) === contentType,
        { path: ["bytes"], message: "La imagen debe ser un WebP válido" }
    );

    /**
     * Returns the schema for uploading a WebP image
     *
     * @returns Image upload schema
     */
    static getUploadSchema(): typeof CharacterImagesSchema.IMAGE_SCHEMA {
        return CharacterImagesSchema.IMAGE_SCHEMA;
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
