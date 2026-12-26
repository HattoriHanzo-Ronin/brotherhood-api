import type { ForumCategory, ForumCategoryId, ForumCategoriesQuery } from "../types/forum-categories/forum-categories-model.js";
import type { CreateForumCategoryFacadeParams, UpdateForumCategoryFacadeParams } from "../types/forum-categories/forum-categories-facade.js";

export default interface ForumCategoriesFacade {
    /**
     * Returns forum categories
     *
     * @param params.group_id Optional group identifier
     * @returns Matching records
     */
    getAll(params: ForumCategoriesQuery): Promise<ForumCategory[]>;

    /**
     * Returns a category
     *
     * @param params.id Category identifier
     * @returns Category details
     */
    getById(params: ForumCategoryId): Promise<ForumCategory>;

    /**
     * Creates a category
     *
     * @param params.category Category data
     * @returns Created category
     */
    create(params: CreateForumCategoryFacadeParams): Promise<ForumCategory>;

    /**
     * Updates a category
     *
     * @param params.id Category identifier
     * @param params.data Fields to update
     * @returns Updated category
     */
    update(params: UpdateForumCategoryFacadeParams): Promise<ForumCategory>;

    /**
     * Deletes a category
     *
     * @param params.id Category identifier
     * @returns Deleted identifier
     */
    delete(params: ForumCategoryId): Promise<ForumCategoryId>;
}
