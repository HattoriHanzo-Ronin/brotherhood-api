import type { GiftsControllerDependencies, ListGiftsHandler, CreateGiftHandler, UpdateGiftHandler, DeleteGiftHandler } from "../types/gifts/gifts-controller.js";
import GiftsSchema from "../schemas/gifts-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Shared gifts controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class GiftsController {
    private readonly giftsFacade: GiftsControllerDependencies["giftsFacade"];

    constructor({ giftsFacade }: GiftsControllerDependencies) {
        this.giftsFacade = giftsFacade;
    }

    getAll: ListGiftsHandler = async (_req, res) => {
        res.json(await this.giftsFacade.getAll());
    };

    create: CreateGiftHandler = async ({ body }, res) => {
        const gift = validateData(body, GiftsSchema.getCreateSchema());
        res.status(201).json(await this.giftsFacade.create({ gift }));
    };

    update: UpdateGiftHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, GiftsSchema.getUpdateSchema());
        res.json(await this.giftsFacade.update({ id, data }));
    };

    delete: DeleteGiftHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.giftsFacade.delete({ id }));
    };
}
