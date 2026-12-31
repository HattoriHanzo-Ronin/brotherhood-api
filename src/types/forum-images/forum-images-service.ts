import type ImageConversionService from "../../services/image-conversion-service.js";
import type { ConvertImageParams } from "../image-conversion/image-conversion-service.js";
import type { UserId } from "../users/users-model.js";
import type { ForumPostId } from "../forum-posts/forum-posts-model.js";
import type { FORUM_IMAGE_INPUT_TYPE } from "../../config/forum-images.js";

export type ForumImageInputType = typeof FORUM_IMAGE_INPUT_TYPE[keyof typeof FORUM_IMAGE_INPUT_TYPE];
export type ForumImageUpload = { bytes: Buffer; contentType: ForumImageInputType };
export type ConvertForumImageParams = ConvertImageParams;
export type ForumImageId = { userId: UserId["id"]; imageId: string };
export type ForumPostImagesLocation = { postId: ForumPostId["id"] };
export type CleanupForumImagesParams = { postIds: ForumPostImagesLocation["postId"][] };
export type StoredForumImage = ForumPostImagesLocation & ForumImageId;
export type SaveForumImageParams = ForumPostImagesLocation & Pick<ForumImageId, "userId"> & { bytes: Buffer };
export type ForumImagesServiceDependencies = { imageDirectory: string; imageConversionService: ImageConversionService };
