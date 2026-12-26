const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPE = Object.freeze({ jpeg: "image/jpeg", png: "image/png" } as const);

export { MAX_IMAGE_BYTES, IMAGE_TYPE };
