import type ImageConversionService from "../../services/image-conversion-service.js";
import type ImageStorage from "../../utils/storage/image-storage.js";
import type { ApiErrorOptions } from "../utils/api-error.js";

export type CharacterImagesServiceDependencies = {
    imageStorage: ImageStorage;
    imageConversionService: ImageConversionService;
    notFoundError: Pick<ApiErrorOptions, "apiError" | "message">;
};
