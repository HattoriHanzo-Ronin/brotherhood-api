import type ForumImagesService from "../../services/forum-images-service.js";
import type ForumThreadsService from "../../services/forum-threads-service.js";
import type ForumCategoriesService from "../../services/forum-categories-service.js";
import type ForumPostsService from "../../services/forum-posts-service.js";

export type ForumThreadsFacadeDependencies<Transaction> = {
    forumThreadsService: ForumThreadsService<Transaction>;
    forumCategoriesService: ForumCategoriesService<Transaction>;
    forumPostsService: ForumPostsService<Transaction>;
    forumImagesService: ForumImagesService;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
