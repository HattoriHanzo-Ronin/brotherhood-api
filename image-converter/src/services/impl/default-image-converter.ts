import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { IMAGE_TYPE, MAX_IMAGE_BYTES } from "../../config/images.js";
import ImageConversionError from "../../utils/error/image-conversion-error.js";
import type { ConvertImageParams } from "../../types/images.js";
import type ImageConverter from "../image-converter.js";

/**
 * Default FFmpeg image converter
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultImageConverter implements ImageConverter {
    private static readonly FFMPEG_PATH: typeof import("ffmpeg-static").default = createRequire(import.meta.url)("ffmpeg-static");
    private static readonly MAX_PIXELS = 25_000_000;
    private static readonly MAX_SIDE = 1600;
    private static readonly CONVERSION_TIMEOUT = 15_000;

    async convert({ bytes, contentType }: ConvertImageParams) {
        const { FFMPEG_PATH, MAX_SIDE, MAX_PIXELS, CONVERSION_TIMEOUT } = DefaultImageConverter;
        if (!FFMPEG_PATH) {
            throw new Error("FFmpeg is unavailable");
        }

        const demuxer = contentType === IMAGE_TYPE.jpeg ? "jpeg_pipe" : "png_pipe";
        return new Promise<Buffer>((resolveImage, reject) => {
            const child = execFile(FFMPEG_PATH, [
                "-nostdin", "-loglevel", "error", "-xerror", "-protocol_whitelist", "pipe",
                "-max_alloc", "268435456", "-threads", "2", "-filter_threads", "2",
                "-max_pixels", String(MAX_PIXELS), "-f", demuxer, "-i", "pipe:0",
                "-map", "0:v:0", "-frames:v", "1",
                "-vf", `scale='min(iw,${MAX_SIDE})':'min(ih,${MAX_SIDE})':force_original_aspect_ratio=decrease`,
                "-c:v", "libwebp", "-lossless", "0", "-quality", "90", "-compression_level", "6",
                "-map_metadata", "-1", "-f", "webp", "pipe:1"
            ], { encoding: "buffer", maxBuffer: MAX_IMAGE_BYTES, timeout: CONVERSION_TIMEOUT, killSignal: "SIGKILL" }, (error, output) => {
                if (error?.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
                    reject(new ImageConversionError(413, "Converted image exceeds the size limit"));
                    return;
                }

                if (error?.code === "ENOENT" || error?.code === "EACCES") {
                    reject(error);
                    return;
                }

                if (error || output.length === 0) {
                    reject(new ImageConversionError(422, "Image could not be decoded or converted", { cause: error }));
                    return;
                }

                resolveImage(output);
            });
            child.stdin?.on("error", () => { /* FFmpeg reports an early decoding failure through its exit status. */ });
            child.stdin?.end(bytes);
        });
    }
}
