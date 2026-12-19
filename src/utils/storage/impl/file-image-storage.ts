import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { mkdir, open, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type ImageStorage from "../image-storage.js";
import type { ImageStorageId, SaveStoredImageParams } from "../../../types/utils/image-storage.js";
import type { FileImageStorageDependencies } from "../../../types/utils/file-image-storage.js";

/**
 * File image storage
 *
 * @author HattoriHanzo-Ronin
 */
export default class FileImageStorage implements ImageStorage {
    private readonly dependencies: FileImageStorageDependencies;

    constructor(dependencies: FileImageStorageDependencies) {
        this.dependencies = { ...dependencies, imageDirectory: resolve(dependencies.imageDirectory) };
    }

    async get({ id }: ImageStorageId) {
        const { imageDirectory, maxBytes } = this.dependencies;
        try {
            const file = await open(join(imageDirectory, id), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
            try {
                const stat = await file.stat();
                if (!stat.isFile() || stat.size > maxBytes) {
                    throw new Error("Stored image is invalid");
                }

                return await file.readFile();
            } finally {
                await file.close();
            }
        } catch (error) {
            if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ELOOP")) {
                return null;
            }

            throw error;
        }
    }

    async save({ id, bytes }: SaveStoredImageParams) {
        const { imageDirectory } = this.dependencies;
        await mkdir(imageDirectory, { recursive: true });
        const temporaryPath = join(imageDirectory, `.${id}.${randomUUID()}.tmp`);
        try {
            await writeFile(temporaryPath, bytes, { flag: "wx", mode: 0o640 });
            await rename(temporaryPath, join(imageDirectory, id));
        } catch (error) {
            try {
                await rm(temporaryPath, { force: true });
            } catch (cleanupError) {
                throw new AggregateError([error, cleanupError], "Failed to write and clean up stored image");
            }

            throw error;
        }
    }

    async delete({ id }: ImageStorageId) {
        await rm(join(this.dependencies.imageDirectory, id), { force: true });
    }
}
