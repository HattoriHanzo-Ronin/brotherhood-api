import type { ImageInputType } from "../image-conversion/image-conversion-service.js";
import type { CHARACTER_IMAGE_TYPE } from "../../config/character-images.js";

export type CharacterImageId = { id: string };
export type CharacterImageType = typeof CHARACTER_IMAGE_TYPE;
export type CharacterImage = { bytes: Buffer; contentType: CharacterImageType };
export type SaveCharacterImageParams = CharacterImageId & { bytes: Buffer; contentType: ImageInputType };
