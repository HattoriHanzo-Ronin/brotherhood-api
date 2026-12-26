import type { ForumThreadsControllerDependencies, GetAllForumThreadsHandler, GetForumThreadHandler, CreateForumThreadHandler, UpdateForumThreadHandler, DeleteForumThreadHandler } from "../types/forum-threads/forum-threads-controller.js";
import ForumThreadsSchema from "../schemas/forum-threads-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Forum threads controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumThreadsController {
    private readonly forumThreadsFacade: ForumThreadsControllerDependencies["forumThreadsFacade"];

    constructor({ forumThreadsFacade }: ForumThreadsControllerDependencies) {
        this.forumThreadsFacade = forumThreadsFacade;
    }

    getAll: GetAllForumThreadsHandler = async ({ query }, res) => {
        const filters = validateData(query, ForumThreadsSchema.getQuerySchema());
        res.json(await this.forumThreadsFacade.getAll(filters));
    };

    getById: GetForumThreadHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumThreadsFacade.getById({ id }));
    };

    create: CreateForumThreadHandler = async ({ body, user: authUser }, res) => {
        const thread = validateData(body, ForumThreadsSchema.getCreateSchema());
        res.status(201).json(await this.forumThreadsFacade.create({ thread, authUser }));
    };

    update: UpdateForumThreadHandler = async ({ params, body, user: authUser }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, ForumThreadsSchema.getUpdateSchema());
        res.json(await this.forumThreadsFacade.update({ id, data, authUser }));
    };

    delete: DeleteForumThreadHandler = async ({ params, user: authUser }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumThreadsFacade.delete({ id, authUser }));
    };
}
