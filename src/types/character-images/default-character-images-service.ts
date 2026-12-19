import type ImageStorage from "../../utils/storage/image-storage.js";
import type { ApiErrorOptions } from "../utils/api-error.js";

export type CharacterImagesServiceDependencies = {
    imageStorage: ImageStorage;
    notFoundError: Pick<ApiErrorOptions, "apiError" | "message">;
};
