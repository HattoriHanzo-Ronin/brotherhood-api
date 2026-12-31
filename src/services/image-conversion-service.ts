import type { ConvertImageParams } from "../types/image-conversion/image-conversion-service.js";

export default interface ImageConversionService {
    /**
     * Converts a JPEG or PNG image to validated WebP bytes
     *
     * @param params.bytes Source image bytes
     * @param params.contentType Source media type
     * @returns Converted WebP image
     */
    convert(params: ConvertImageParams): Promise<Buffer>;
}
