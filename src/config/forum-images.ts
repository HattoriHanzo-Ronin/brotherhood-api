import { CHARACTER_IMAGE_TYPE } from "./character-images.js";

const FORUM_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const FORUM_IMAGE_INPUT_TYPE = Object.freeze({ jpeg: "image/jpeg", png: "image/png", webp: CHARACTER_IMAGE_TYPE } as const);

export { FORUM_IMAGE_MAX_BYTES, FORUM_IMAGE_INPUT_TYPE };
