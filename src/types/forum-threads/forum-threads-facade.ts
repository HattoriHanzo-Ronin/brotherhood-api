import type { ForumPost, ForumPostDetails } from "../forum-posts/forum-posts-model.js";
import type { ForumThreadData, UpdateForumThreadData, ForumThreadId } from "./forum-threads-model.js";
import type { AuthUserParams } from "../auth/auth-facade.js";

export type CreateForumThread = Pick<ForumThreadData, "category_id" | "title"> & { content: ForumPost["content"] };
export type CreateForumThreadFacadeParams = AuthUserParams & { thread: CreateForumThread };
export type UpdateForumThreadFacadeParams = ForumThreadId & AuthUserParams & { data: UpdateForumThreadData };
export type DeleteForumThreadFacadeParams = ForumThreadId & AuthUserParams;
export type CheckForumThreadOwnerParams = AuthUserParams & { initialPost: ForumPostDetails };
