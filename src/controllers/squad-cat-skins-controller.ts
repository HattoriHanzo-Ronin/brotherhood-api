import idSchema from "../schemas/common/id-schema.js";
import SquadCatSkinsSchema from "../schemas/squad-cat-skins-schema.js";
import ZodUtils from "../utils/zod-utils.js";
import type {
    GetSquadCatSkinImageHandler, SaveSquadCatSkinImageHandler, SquadCatSkinsControllerDependencies, CreateSquadCatSkinHandler, DeleteSquadCatSkinHandler, GetAllSquadCatSkinsHandler, UpdateSquadCatSkinHandler
} from "../types/squad-cat-skins/squad-cat-skins-controller.js";
import { CHARACTER_IMAGE_TYPE } from "../config/character-images.js";
import API_ERROR from "../config/errors.js";
import CharacterImagesSchema from "../schemas/character-images-schema.js";
import ApiError from "../utils/error/api-error.js";

const { validateData } = ZodUtils;

/**
 * Squad cat skins controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class SquadCatSkinsController {
    private readonly squadCatSkinsFacade: SquadCatSkinsControllerDependencies["squadCatSkinsFacade"];

    constructor({ squadCatSkinsFacade }: SquadCatSkinsControllerDependencies) {
        this.squadCatSkinsFacade = squadCatSkinsFacade;
    }

    getAll: GetAllSquadCatSkinsHandler = async (_req, res) => {
        res.json(await this.squadCatSkinsFacade.getAll());
    };

    create: CreateSquadCatSkinHandler = async ({ body }, res) => {
        const skin = validateData(body, SquadCatSkinsSchema.getCreateSchema());
        res.status(201).json(await this.squadCatSkinsFacade.create({ skin }));
    };

    update: UpdateSquadCatSkinHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, SquadCatSkinsSchema.getUpdateSchema());
        res.json(await this.squadCatSkinsFacade.update({ id, data }));
    };

    getImage: GetSquadCatSkinImageHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        const { bytes, contentType } = await this.squadCatSkinsFacade.getImage({ id });
        res.type(contentType).set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).send(bytes);
    };

    saveImage: SaveSquadCatSkinImageHandler = async ({ params, body, headers }, res) => {
        const { id } = validateData(params, idSchema);
        const mediaType = headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
        if (mediaType !== CHARACTER_IMAGE_TYPE) {
            throw new ApiError(415, API_ERROR.unsupportedCharacterImageType, "Solo se admiten imágenes WebP");
        }

        const image = validateData({ bytes: body, contentType: mediaType }, CharacterImagesSchema.getUploadSchema());
        await this.squadCatSkinsFacade.saveImage({ id, ...image });
        res.status(204).end();
    };

    delete: DeleteSquadCatSkinHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.squadCatSkinsFacade.delete({ id }));
    };
}
