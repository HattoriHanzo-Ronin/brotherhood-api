import type { ForumGroupsControllerDependencies, GetAllForumGroupsHandler, GetForumGroupHandler, CreateForumGroupHandler, UpdateForumGroupHandler, DeleteForumGroupHandler } from "../types/forum-groups/forum-groups-controller.js";
import ForumGroupsSchema from "../schemas/forum-groups-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Forum groups controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumGroupsController {
    private readonly forumGroupsFacade: ForumGroupsControllerDependencies["forumGroupsFacade"];

    constructor({ forumGroupsFacade }: ForumGroupsControllerDependencies) {
        this.forumGroupsFacade = forumGroupsFacade;
    }

    getAll: GetAllForumGroupsHandler = async (_req, res) => {
        res.json(await this.forumGroupsFacade.getAll());
    };

    getById: GetForumGroupHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumGroupsFacade.getById({ id }));
    };

    create: CreateForumGroupHandler = async ({ body }, res) => {
        const group = validateData(body, ForumGroupsSchema.getCreateSchema());
        res.status(201).json(await this.forumGroupsFacade.create({ group }));
    };

    update: UpdateForumGroupHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, ForumGroupsSchema.getUpdateSchema());
        res.json(await this.forumGroupsFacade.update({ id, data }));
    };

    delete: DeleteForumGroupHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumGroupsFacade.delete({ id }));
    };
}
