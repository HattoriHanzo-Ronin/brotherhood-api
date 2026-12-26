import type { ForumImageId } from "../forum-images/forum-images-service.js";
import type { GetForumPostImageParams } from "./forum-posts-facade.js";
import type { RequestHandler } from "express";
import type ForumPostsFacade from "../../facades/forum-posts-facade.js";
import type { ForumPostDetails, ForumPostId, ForumPostsPage, UpdateForumPostData } from "./forum-posts-model.js";
import type { CreateForumPost } from "./forum-posts-facade.js";

export type ForumPostsControllerDependencies = { forumPostsFacade: ForumPostsFacade };
export type GetAllForumPostsHandler = RequestHandler<Record<string, never>, ForumPostsPage>;
export type GetForumPostHandler = RequestHandler<ForumPostId, ForumPostDetails>;
export type CreateForumPostHandler = RequestHandler<Record<string, never>, ForumPostDetails, CreateForumPost>;
export type UpdateForumPostHandler = RequestHandler<ForumPostId, ForumPostDetails, UpdateForumPostData>;
export type DeleteForumPostHandler = RequestHandler<ForumPostId, ForumPostId>;

export type ListForumPostImagesHandler = RequestHandler<ForumPostId, ForumImageId[]>;
export type GetForumPostImageHandler = RequestHandler<GetForumPostImageParams, Buffer>;
export type UploadForumPostImageHandler = RequestHandler<ForumPostId, ForumImageId, Buffer>;
export type DeleteForumPostImageHandler = RequestHandler<GetForumPostImageParams, void>;
