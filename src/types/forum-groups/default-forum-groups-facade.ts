import type ForumThreadsService from "../../services/forum-threads-service.js";
import type ForumPostsService from "../../services/forum-posts-service.js";
import type ForumCategoriesService from "../../services/forum-categories-service.js";
import type ForumImagesService from "../../services/forum-images-service.js";
import type ForumGroupsService from "../../services/forum-groups-service.js";

export type ForumGroupsFacadeDependencies<Transaction> = {
    forumGroupsService: ForumGroupsService<Transaction>;
    forumCategoriesService: ForumCategoriesService<Transaction>;
    forumThreadsService: ForumThreadsService<Transaction>;
    forumPostsService: ForumPostsService<Transaction>;
    forumImagesService: ForumImagesService;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
