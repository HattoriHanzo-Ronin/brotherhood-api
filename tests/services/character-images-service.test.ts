import { describe, expect, it, vi } from "vitest";
import DefaultCharacterImagesService from "../../src/services/impl/default-character-images-service.js";
import type ImageStorage from "../../src/utils/storage/image-storage.js";

const IMAGE = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

function createService(): { service: DefaultCharacterImagesService; storage: ImageStorage } {
    const storage: ImageStorage = {
        get: vi.fn(async () => IMAGE),
        save: vi.fn(async () => {}),
        delete: vi.fn(async () => {})
    };
    return {
        storage,
        service: new DefaultCharacterImagesService({
            imageConversionService: { convert: vi.fn(async () => IMAGE) },
            imageStorage: storage, notFoundError: { apiError: "IMAGE_NOT_FOUND", message: "Imagen no encontrada" }
        })
    };
}

describe("DefaultCharacterImagesService", () => {
    it("returns stored WebP bytes and their media type", async () => {
        const { service } = createService();
        await expect(service.get({ id: ID })).resolves.toEqual({ bytes: IMAGE, contentType: "image/webp" });
    });

    it("uses the consuming entity's missing-image error", async () => {
        const { service, storage } = createService();
        vi.mocked(storage.get).mockResolvedValueOnce(null);
        await expect(service.get({ id: ID })).rejects.toMatchObject({ status: 404, code: "IMAGE_NOT_FOUND" });
    });

    it("reports corrupt stored bytes and propagates storage failures", async () => {
        const { service, storage } = createService();
        vi.mocked(storage.get).mockResolvedValueOnce(Buffer.from("invalid"));
        await expect(service.get({ id: ID })).rejects.toThrow("Stored character image format is invalid");
        const failure = new Error("Image directory unavailable");
        vi.mocked(storage.get).mockRejectedValueOnce(failure);
        await expect(service.get({ id: ID })).rejects.toBe(failure);
    });
});
