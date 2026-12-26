import type ImagesController from "../controllers/images-controller.js";
import type { RequestHandler } from "express";
import type { IMAGE_TYPE } from "../config/images.js";
import type ImageConverter from "../services/image-converter.js";

export type ImageInputType = typeof IMAGE_TYPE[keyof typeof IMAGE_TYPE];
export type ConvertImageParams = { bytes: Buffer; contentType: ImageInputType };
export type ConvertImageHandler = RequestHandler<Record<string, never>, Buffer, Buffer>;
export type ImageControllerDependencies = { imageConverter: ImageConverter };
export type ImageRouterDependencies = { imageController: ImagesController };
