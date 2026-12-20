import idSchema from "../schemas/common/id-schema.js";
import SquadCatsSchema from "../schemas/squad-cats-schema.js";
import ZodUtils from "../utils/zod-utils.js";
import type {
    GetSquadCatImageHandler, SaveSquadCatImageHandler, SquadCatsControllerDependencies, CreateSquadCatHandler, DeleteSquadCatHandler, GetAllSquadCatsHandler, UpdateSquadCatHandler
} from "../types/squad-cats/squad-cats-controller.js";
import { CHARACTER_IMAGE_TYPE } from "../config/character-images.js";
import API_ERROR from "../config/errors.js";
import CharacterImagesSchema from "../schemas/character-images-schema.js";
import ApiError from "../utils/error/api-error.js";

const { validateData } = ZodUtils;

/**
 * Squad cats controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class SquadCatsController {
    private readonly squadCatsFacade: SquadCatsControllerDependencies["squadCatsFacade"];

    constructor({ squadCatsFacade }: SquadCatsControllerDependencies) {
        this.squadCatsFacade = squadCatsFacade;
    }

    getAll: GetAllSquadCatsHandler = async (_req, res) => {
        res.json(await this.squadCatsFacade.getAll());
    };

    create: CreateSquadCatHandler = async ({ body }, res) => {
        const cat = validateData(body, SquadCatsSchema.getCreateSchema());
        res.status(201).json(await this.squadCatsFacade.create({ cat }));
    };

    update: UpdateSquadCatHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, SquadCatsSchema.getUpdateSchema());
        res.json(await this.squadCatsFacade.update({ id, data }));
    };

    getImage: GetSquadCatImageHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        const { bytes, contentType } = await this.squadCatsFacade.getImage({ id });
        res.type(contentType).set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).send(bytes);
    };

    saveImage: SaveSquadCatImageHandler = async ({ params, body, headers }, res) => {
        const { id } = validateData(params, idSchema);
        const mediaType = headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
        if (mediaType !== CHARACTER_IMAGE_TYPE) {
            throw new ApiError(415, API_ERROR.unsupportedCharacterImageType, "Solo se admiten imágenes WebP");
        }

        const image = validateData({ bytes: body, contentType: mediaType }, CharacterImagesSchema.getUploadSchema());
        await this.squadCatsFacade.saveImage({ id, ...image });
        res.status(204).end();
    };

    delete: DeleteSquadCatHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.squadCatsFacade.delete({ id }));
    };
}
