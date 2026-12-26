import { IMAGE_TYPE } from "../config/images.js";
import ImageConversionError from "../utils/error/image-conversion-error.js";
import type { ConvertImageHandler, ImageControllerDependencies } from "../types/images.js";

const { jpeg, png } = IMAGE_TYPE;

/**
 * Image conversion controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class ImagesController {
    private readonly imageConverter: ImageControllerDependencies["imageConverter"];

    constructor({ imageConverter }: ImageControllerDependencies) {
        this.imageConverter = imageConverter;
    }

    convert: ConvertImageHandler = async ({ body: bytes, headers }, res) => {
        const contentType = headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
        if (contentType !== jpeg && contentType !== png) {
            throw new ImageConversionError(415, "Only JPEG and PNG are accepted");
        }

        if (!Buffer.isBuffer(bytes) || !bytes.length) {
            throw new ImageConversionError(400, "Image body is required");
        }

        res.type("image/webp").send(await this.imageConverter.convert({ bytes, contentType }));
    };
}
