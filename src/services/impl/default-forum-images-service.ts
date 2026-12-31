import { randomUUID } from "node:crypto";
import type { Dirent } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import API_ERROR from "../../config/errors.js";
import { FORUM_IMAGE_MAX_BYTES } from "../../config/forum-images.js";
import LOG_EVENT from "../../config/log-events.js";
import type { CleanupForumImagesParams, ForumImagesServiceDependencies, ConvertForumImageParams, ForumPostImagesLocation, SaveForumImageParams, StoredForumImage } from "../../types/forum-images/forum-images-service.js";
import ApiError from "../../utils/error/api-error.js";
import Logger from "../../utils/logger/logger.js";
import FileImageStorage from "../../utils/storage/impl/file-image-storage.js";
import type ForumImagesService from "../forum-images-service.js";

const { forumImageNotFound } = API_ERROR;

/**
 * Default forum images service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumImagesService implements ForumImagesService {
    private static readonly LOGGER = Logger.getLogger(DefaultForumImagesService);
    private static readonly USER_ID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;
    private static readonly IMAGE_ID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

    private readonly imageDirectory: string;

    constructor(private readonly dependencies: ForumImagesServiceDependencies) {
        this.imageDirectory = resolve(dependencies.imageDirectory);
    }

    convert(params: ConvertForumImageParams) {
        return this.dependencies.imageConversionService.convert(params);
    }

    async save({ bytes, userId, ...location }: SaveForumImageParams) {
        const imageId = randomUUID();
        await this.storage({ ...location, userId }).save({ id: imageId, bytes });
        return { userId, imageId };
    }

    async list(location: ForumPostImagesLocation) {
        const postDirectory = this.path(location);
        const directories = await this.readDirectory({ directory: postDirectory });
        const images = await Promise.all(directories.filter((entry) => {
            return entry.isDirectory() && DefaultForumImagesService.USER_ID.test(entry.name);
        }).map(async ({ name: userId }) => {
            const files = await this.readDirectory({ directory: join(postDirectory, userId) });
            return files.filter((entry) => entry.isFile() && DefaultForumImagesService.IMAGE_ID.test(entry.name))
                .map(({ name: imageId }) => ({ userId, imageId }));
        }));
        return images.flat().sort(({ imageId: leftImageId }, { imageId: rightImageId }) => leftImageId.localeCompare(rightImageId));
    }

    async get({ imageId, ...location }: StoredForumImage) {
        const bytes = await this.storage(location).get({ id: imageId.toLowerCase() });
        if (!bytes) {
            throw new ApiError(404, forumImageNotFound, "La imagen no existe");
        }

        return bytes;
    }

    async delete({ imageId, ...location }: StoredForumImage) {
        await this.get({ imageId, ...location });
        await this.storage(location).delete({ id: imageId.toLowerCase() });
    }

    async cleanup({ postIds }: CleanupForumImagesParams) {
        for (const postId of postIds) {
            try {
                await rm(this.path({ postId }), { recursive: true, force: true });
            } catch (error) {
                DefaultForumImagesService.LOGGER.error({
                    event: LOG_EVENT.forumImageCleanupFailed, message: "Failed to clean up forum images",
                    context: `Post: ${postId}`, error
                });
            }
        }
    }

    private storage({ userId, ...location }: Omit<StoredForumImage, "imageId">): FileImageStorage {
        return new FileImageStorage({ imageDirectory: join(this.path(location), userId.toLowerCase()), maxBytes: FORUM_IMAGE_MAX_BYTES });
    }

    private async readDirectory({ directory }: { directory: string }): Promise<Dirent[]> {
        try {
            return await readdir(directory, { withFileTypes: true });
        } catch (error) {
            if (error instanceof Error && "code" in error && error.code === "ENOENT") {
                return [];
            }

            throw error;
        }
    }

    private path({ postId }: ForumPostImagesLocation): string {
        return join(this.imageDirectory, postId);
    }
}
