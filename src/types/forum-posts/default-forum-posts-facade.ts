import type ForumImagesService from "../../services/forum-images-service.js";
import type ForumPostsService from "../../services/forum-posts-service.js";
import type ForumThreadsService from "../../services/forum-threads-service.js";

export type ForumPostsFacadeDependencies<Transaction> = {
    forumPostsService: ForumPostsService<Transaction>;
    forumThreadsService: ForumThreadsService<Transaction>;
    forumImagesService: ForumImagesService;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
