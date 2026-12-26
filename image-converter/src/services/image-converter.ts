import type { ConvertImageParams } from "../types/images.js";

export default interface ImageConverter {
    /**
     * Converts a JPEG or PNG image to WebP
     *
     * @param params.bytes Original image bytes
     * @param params.contentType Input format
     * @returns WebP bytes
     */
    convert(params: ConvertImageParams): Promise<Buffer>;
}
