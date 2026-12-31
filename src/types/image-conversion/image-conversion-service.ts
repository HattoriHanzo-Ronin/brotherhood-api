import type { IMAGE_INPUT_TYPE } from "../../config/image-conversion.js";
import type { ApiErrorOptions } from "../utils/api-error.js";

export type ImageInputType = typeof IMAGE_INPUT_TYPE[keyof typeof IMAGE_INPUT_TYPE];
export type ConvertImageParams = { bytes: Buffer; contentType: Exclude<ImageInputType, typeof IMAGE_INPUT_TYPE.webp> };
export type ImageConversionServiceDependencies = { converterOrigin: string; invalidImageError: Pick<ApiErrorOptions, "apiError" | "message"> };
