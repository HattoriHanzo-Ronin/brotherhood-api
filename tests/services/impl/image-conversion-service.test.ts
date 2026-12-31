import { createServer } from "node:http";
import { once } from "node:events";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import createConverterApp from "../../../image-converter/src/app.js";
import ImagesController from "../../../image-converter/src/controllers/images-controller.js";
import DefaultImageConverter from "../../../image-converter/src/services/impl/default-image-converter.js";
import DefaultImageConversionService from "../../../src/services/impl/default-image-conversion-service.js";
import DefaultCharacterImagesService from "../../../src/services/impl/default-character-images-service.js";
import CharacterImagesSchema from "../../../src/schemas/character-images-schema.js";
import { CHARACTER_IMAGE_MAX_BYTES } from "../../../src/config/character-images.js";
import type ImageStorage from "../../../src/utils/storage/image-storage.js";
import type { ConvertImageParams } from "../../../src/types/image-conversion/image-conversion-service.js";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAACXBIWXMAAAABAAAAAQBPJcTWAAAAFUlEQVR4nGNgYPhHIhrVMKph2GoAAAvM/gFuVngMAAAAAElFTkSuQmCC", "base64");
const JPEG = Buffer.from("/9j/4AAQSkZJRgABAgAAAQABAAD//gAPTGF2YzYxLjMuMTAwAP/bAEMACAQEBAQEBQUFBQUFBgYGBgYGBgYGBgcHBwgICAcHBwYGBwYGBwcICAgICQkJCAgICAkJCgoKDAwLCw4ODhERFP/EAEwAAQEAAAAAAAAAAAAAAAAAAAAHAQEBAAAAAAAAAAAAAAAAAAAFBxABAAAAAAAAAAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIABAAEAMBIgACEQADEQD/2gAMAwEAAhEDEQA/AI4Av4t//9k=", "base64");
const WEBP = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("Shared HTTP image conversion", () => {
    const server = createServer(createConverterApp({ imageController: new ImagesController({ imageConverter: new DefaultImageConverter() }) }));
    let converter: DefaultImageConversionService;

    beforeAll(async () => {
        server.listen(0, "127.0.0.1");
        await once(server, "listening");
        const address = server.address();
        if (!address || typeof address === "string") {
            throw new Error("Missing converter test address");
        }

        converter = new DefaultImageConversionService({
            converterOrigin: `http://127.0.0.1:${address.port}`,
            invalidImageError: { apiError: "CHARACTER_IMAGE_INVALID", message: "No se pudo convertir la imagen" }
        });
    });
    afterAll(async () => {
        await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    });
    afterEach(() => vi.restoreAllMocks());

    function service() {
        const storage: ImageStorage = { get: vi.fn(async () => WEBP), save: vi.fn(async () => {}), delete: vi.fn(async () => {}) };
        return {
            storage,
            images: new DefaultCharacterImagesService({ imageStorage: storage, imageConversionService: converter, notFoundError: { apiError: "IMAGE_NOT_FOUND", message: "Imagen no encontrada" } })
        };
    }

    it.each<[ConvertImageParams["contentType"], Buffer]>([["image/png", PNG], ["image/jpeg", JPEG]])("converts real %s bytes before storage", async (contentType, bytes) => {
        const { images, storage } = service();
        await images.save({ id: ID, bytes, contentType });
        expect(storage.save).toHaveBeenCalledOnce();
        const [saved] = vi.mocked(storage.save).mock.calls[0];
        expect(saved.id).toBe(ID);
        expect(CharacterImagesSchema.getContentType(saved.bytes)).toBe("image/webp");
    });

    it("stores WebP byte for byte without contacting the converter", async () => {
        const fetch = vi.spyOn(globalThis, "fetch");
        const { images, storage } = service();
        await images.save({ id: ID, bytes: WEBP, contentType: "image/webp" });
        expect(storage.save).toHaveBeenCalledWith({ id: ID, bytes: WEBP });
        expect(fetch).not.toHaveBeenCalled();
    });

    it("reports undecodable input without replacing a stored image", async () => {
        const { images, storage } = service();
        await expect(images.save({ id: ID, bytes: PNG.subarray(0, 10), contentType: "image/png" }))
            .rejects.toMatchObject({ status: 422, code: "CHARACTER_IMAGE_INVALID" });
        expect(storage.save).not.toHaveBeenCalled();
    });

    it("preserves storage on connection failure and rejects invalid or oversized converter output", async () => {
        const { images, storage } = service();
        const fetch = vi.spyOn(globalThis, "fetch");
        fetch.mockRejectedValueOnce(new Error("Connection refused"));
        await expect(images.save({ id: ID, bytes: PNG, contentType: "image/png" })).rejects.toThrow("Connection refused");
        for (const response of [
            new Response("invalid", { headers: { "Content-Type": "image/webp" } }),
            new Response(Buffer.alloc(CHARACTER_IMAGE_MAX_BYTES + 1), { headers: { "Content-Type": "image/webp" } })
        ]) {
            fetch.mockResolvedValueOnce(response);
            await expect(images.save({ id: ID, bytes: PNG, contentType: "image/png" })).rejects.toThrow();
        }
        expect(storage.save).not.toHaveBeenCalled();
    });
});
