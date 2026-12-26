import type { ForumImageId, ForumImageUpload } from "../forum-images/forum-images-service.js";
import type { ForumPostDetails } from "../forum-posts/forum-posts-model.js";
import type { ForumPostData, UpdateForumPostData, ForumPostId } from "./forum-posts-model.js";
import type { AuthUserParams } from "../auth/auth-facade.js";

export type CreateForumPost = Pick<ForumPostData, "thread_id" | "content">;
export type CreateForumPostFacadeParams = AuthUserParams & { post: CreateForumPost };
export type UpdateForumPostFacadeParams = ForumPostId & AuthUserParams & { data: UpdateForumPostData };
export type DeleteForumPostFacadeParams = ForumPostId & AuthUserParams;
export type CheckForumPostOwnerParams = AuthUserParams & { post: ForumPostDetails };

export type GetForumPostImageParams = ForumPostId & ForumImageId;
export type UploadForumPostImageParams = ForumPostId & AuthUserParams & ForumImageUpload;
export type DeleteForumPostImageParams = GetForumPostImageParams & AuthUserParams;
