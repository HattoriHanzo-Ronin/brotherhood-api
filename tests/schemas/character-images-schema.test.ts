import { describe, expect, it } from "vitest";
import { CHARACTER_IMAGE_MAX_BYTES } from "../../src/config/character-images.js";
import CharacterImagesSchema from "../../src/schemas/character-images-schema.js";

const WEBP = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
const LOSSLESS_WEBP = Buffer.from("UklGRhoAAABXRUJQVlA4TA4AAAAvAAAAAAfQ//73v/+BiA==", "base64");

describe("CharacterImagesSchema", () => {
    it.each([WEBP, LOSSLESS_WEBP])("accepts supported lossy and lossless WebP containers", (bytes) => {
        expect(CharacterImagesSchema.getUploadSchema().parse({ bytes, contentType: "image/webp" }))
            .toEqual({ bytes, contentType: "image/webp" });
    });

    it.each(["image/png", "image/jpeg"])("rejects media type %s even with WebP bytes", (contentType) => {
        expect(CharacterImagesSchema.getUploadSchema().safeParse({ bytes: WEBP, contentType }).success).toBe(false);
    });

    it.each([Buffer.from("invalid"), WEBP.subarray(0, -2), Buffer.alloc(CHARACTER_IMAGE_MAX_BYTES + 1)])(
        "rejects malformed, truncated and oversized containers",
        (bytes) => {
            expect(CharacterImagesSchema.getContentType(bytes)).toBeUndefined();
            expect(CharacterImagesSchema.getUploadSchema().safeParse({ bytes, contentType: "image/webp" }).success).toBe(false);
        }
    );

    it("returns validation issues for a non-buffer upload", () => {
        expect(CharacterImagesSchema.getUploadSchema().safeParse({ bytes: "image", contentType: "image/webp" }).success).toBe(false);
    });
});
