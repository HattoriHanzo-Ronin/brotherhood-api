import type ImageConversionService from "../image-conversion-service.js";
import type { ConvertImageParams, ImageConversionServiceDependencies } from "../../types/image-conversion/image-conversion-service.js";
import CharacterImagesSchema from "../../schemas/character-images-schema.js";
import { CHARACTER_IMAGE_MAX_BYTES } from "../../config/character-images.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

const { payloadTooLarge } = API_ERROR;

/**
 * Default HTTP image conversion service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultImageConversionService implements ImageConversionService {
    private static readonly REQUEST_TIMEOUT = 20_000;
    private readonly converterUrl: URL;

    constructor(private readonly dependencies: ImageConversionServiceDependencies) {
        this.converterUrl = new URL("/images/webp", dependencies.converterOrigin);
    }

    async convert({ bytes, contentType }: ConvertImageParams) {
        const response = await fetch(this.converterUrl, {
            method: "POST",
            headers: { "Content-Type": contentType },
            body: new Uint8Array(bytes),
            redirect: "error",
            signal: AbortSignal.timeout(DefaultImageConversionService.REQUEST_TIMEOUT)
        });
        if (!response.ok) {
            await response.body?.cancel();
            if (response.status === 413) {
                throw new ApiError(413, payloadTooLarge, "La imagen convertida supera el tamaño permitido");
            }

            if (response.status === 422) {
                throw new ApiError({ status: 422, ...this.dependencies.invalidImageError });
            }

            throw new Error(`Image converter returned HTTP ${response.status}`);
        }

        if (response.headers.get("Content-Type") !== "image/webp" || !response.body) {
            await response.body?.cancel();
            throw new Error("Image converter returned an invalid response");
        }

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
            for (;;) {
                const { done, value } = await reader.read();
                if (done) {
                    break;
                }

                size += value.byteLength;
                if (size > CHARACTER_IMAGE_MAX_BYTES) {
                    await reader.cancel();
                    throw new ApiError(413, payloadTooLarge, "La imagen convertida supera el tamaño permitido");
                }

                chunks.push(value);
            }
        } finally {
            reader.releaseLock();
        }

        const image = Buffer.concat(chunks, size);
        if (!CharacterImagesSchema.getContentType(image)) {
            throw new Error("Image converter returned invalid WebP bytes");
        }

        return image;
    }
}
