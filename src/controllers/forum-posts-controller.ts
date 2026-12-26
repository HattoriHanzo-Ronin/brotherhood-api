import ForumImagesSchema from "../schemas/forum-images-schema.js";
import ApiError from "../utils/error/api-error.js";
import API_ERROR from "../config/errors.js";
import type { ForumPostsControllerDependencies, GetAllForumPostsHandler, GetForumPostHandler, CreateForumPostHandler, UpdateForumPostHandler, DeleteForumPostHandler, ListForumPostImagesHandler, GetForumPostImageHandler, UploadForumPostImageHandler, DeleteForumPostImageHandler } from "../types/forum-posts/forum-posts-controller.js";
import ForumPostsSchema from "../schemas/forum-posts-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Forum posts controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumPostsController {
    private readonly forumPostsFacade: ForumPostsControllerDependencies["forumPostsFacade"];

    constructor({ forumPostsFacade }: ForumPostsControllerDependencies) {
        this.forumPostsFacade = forumPostsFacade;
    }

    getAll: GetAllForumPostsHandler = async ({ query }, res) => {
        const filters = validateData(query, ForumPostsSchema.getQuerySchema());
        res.json(await this.forumPostsFacade.getAll(filters));
    };

    getById: GetForumPostHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumPostsFacade.getById({ id }));
    };

    create: CreateForumPostHandler = async ({ body, user: authUser }, res) => {
        const post = validateData(body, ForumPostsSchema.getCreateSchema());
        res.status(201).json(await this.forumPostsFacade.create({ post, authUser }));
    };

    update: UpdateForumPostHandler = async ({ params, body, user: authUser }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, ForumPostsSchema.getUpdateSchema());
        res.json(await this.forumPostsFacade.update({ id, data, authUser }));
    };

    delete: DeleteForumPostHandler = async ({ params, user: authUser }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumPostsFacade.delete({ id, authUser }));
    };

    listImages: ListForumPostImagesHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.forumPostsFacade.listImages({ id }));
    };

    getImage: GetForumPostImageHandler = async ({ params }, res) => {
        const image = validateData(params, ForumImagesSchema.getIdSchema());
        const bytes = await this.forumPostsFacade.getImage(image);
        res.type("image/webp").set("X-Content-Type-Options", "nosniff").send(bytes);
    };

    uploadImage: UploadForumPostImageHandler = async ({ params, user: authUser, body: bytes, headers }, res) => {
        const { id } = validateData(params, idSchema);
        const contentType = headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
        if (!ForumImagesSchema.supports(contentType)) {
            throw new ApiError(415, API_ERROR.forumImageTypeUnsupported, "Solo se admiten imágenes JPEG, PNG o WebP");
        }

        const upload = validateData({ bytes, contentType }, ForumImagesSchema.getUploadSchema());
        res.status(201).json(await this.forumPostsFacade.uploadImage({ id, authUser, ...upload }));
    };

    deleteImage: DeleteForumPostImageHandler = async ({ params, user: authUser }, res) => {
        const image = validateData(params, ForumImagesSchema.getIdSchema());
        await this.forumPostsFacade.deleteImage({ ...image, authUser });
        res.status(204).end();
    };
}
