import { CHARACTER_IMAGE_TYPE } from "../../config/character-images.js";
import CharacterImagesSchema from "../../schemas/character-images-schema.js";
import ApiError from "../../utils/error/api-error.js";
import type CharacterImagesService from "../character-images-service.js";
import type { CharacterImagesServiceDependencies } from "../../types/character-images/default-character-images-service.js";
import type { CharacterImageId, SaveCharacterImageParams } from "../../types/character-images/character-images-service.js";

/**
 * Validates and stores character images
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCharacterImagesService implements CharacterImagesService {
    constructor(private readonly dependencies: CharacterImagesServiceDependencies) {}

    async get(params: CharacterImageId) {
        const { imageStorage, notFoundError } = this.dependencies;
        const bytes = await imageStorage.get(params);
        if (bytes === null) {
            throw new ApiError({ status: 404, ...notFoundError });
        }

        const contentType = CharacterImagesSchema.getContentType(bytes);
        if (!contentType) {
            throw new Error("Stored character image format is invalid");
        }

        return { bytes, contentType };
    }

    async save({ id, bytes, contentType }: SaveCharacterImageParams) {
        const image = contentType === CHARACTER_IMAGE_TYPE ? bytes : await this.dependencies.imageConversionService.convert({ bytes, contentType });
        await this.dependencies.imageStorage.save({ id, bytes: image });
    }

    delete(params: CharacterImageId) {
        return this.dependencies.imageStorage.delete(params);
    }
}
