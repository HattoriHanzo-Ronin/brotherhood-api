import type { ForumCategoriesControllerDependencies, GetAllForumCategoriesHandler, GetForumCategoryHandler, CreateForumCategoryHandler, UpdateForumCategoryHandler, DeleteForumCategoryHandler } from "../types/forum-categories/forum-categories-controller.js";
import ForumCategoriesSchema from "../schemas/forum-categories-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Forum categories controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumCategoriesController {
    private readonly forumCategoriesFacade: ForumCategoriesControllerDependencies["forumCategoriesFacade"];

    constructor({ forumCategoriesFacade }: ForumCategoriesControllerDependencies) {
        this.forumCategoriesFacade = forumCategoriesFacade;
    }

    getAll: GetAllForumCategoriesHandler = async ({ query }, res) => {
        const filters = validateData(query, ForumCategoriesSchema.getQuerySchema());
        res.json(await this.forumCategoriesFacade.getAll(filters));
    };

    getById: GetForumCategoryHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumCategoriesFacade.getById({ id }));
    };

    create: CreateForumCategoryHandler = async ({ body }, res) => {
        const category = validateData(body, ForumCategoriesSchema.getCreateSchema());
        res.status(201).json(await this.forumCategoriesFacade.create({ category }));
    };

    update: UpdateForumCategoryHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, ForumCategoriesSchema.getUpdateSchema());
        res.json(await this.forumCategoriesFacade.update({ id, data }));
    };

    delete: DeleteForumCategoryHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumCategoriesFacade.delete({ id }));
    };
}
