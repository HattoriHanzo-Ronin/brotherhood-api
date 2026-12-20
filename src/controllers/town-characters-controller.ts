import type { AddTownCharacterGiftHandler, UpdateTownCharacterGiftHandler, UpdateTownCharacterInteractionHandler, CreateTownCharacterHandler, DeleteTownCharacterHandler, GetAllTownCharactersHandler, GetTownCharacterImageHandler, SaveTownCharacterImageHandler, TownCharactersControllerDependencies, UpdateTownCharacterHandler } from "../types/town-characters/town-characters-controller.js";
import { CHARACTER_IMAGE_TYPE } from "../config/character-images.js";
import API_ERROR from "../config/errors.js";
import CharacterImagesSchema from "../schemas/character-images-schema.js";
import ApiError from "../utils/error/api-error.js";
import idSchema from "../schemas/common/id-schema.js";
import TownCharactersSchema from "../schemas/town-characters-schema.js";
import UserCharacterInteractionsSchema from "../schemas/user-character-interactions-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * Town characters controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class TownCharactersController {
    private readonly townCharactersFacade: TownCharactersControllerDependencies["townCharactersFacade"];

    constructor({ townCharactersFacade }: TownCharactersControllerDependencies) {
        this.townCharactersFacade = townCharactersFacade;
    }

    getAll: GetAllTownCharactersHandler = async ({ user: authUser }, res) => {
        res.json(await this.townCharactersFacade.getAll({ authUser }));
    };

    create: CreateTownCharacterHandler = async ({ user: authUser, body }, res) => {
        const character = validateData(body, TownCharactersSchema.getCreateSchema());
        res.status(201).json(await this.townCharactersFacade.create({ authUser, character }));
    };

    update: UpdateTownCharacterHandler = async ({ user: authUser, params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, TownCharactersSchema.getUpdateSchema());
        res.json(await this.townCharactersFacade.update({ authUser, id, data }));
    };

    addGift: AddTownCharacterGiftHandler = async ({ user: authUser, params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const gift = validateData(body, TownCharactersSchema.getGiftSchema());
        res.status(201).json(await this.townCharactersFacade.addGift({ authUser, id, gift }));
    };

    updateGiftPoints: UpdateTownCharacterGiftHandler = async ({ user: authUser, params, body }, res) => {
        const { id, giftId } = validateData(params, TownCharactersSchema.getGiftRelationSchema());
        const { friendship_points } = validateData(body, TownCharactersSchema.getGiftPointsSchema());
        res.json(await this.townCharactersFacade.updateGiftPoints({ authUser, id, giftId, friendship_points }));
    };

    getImage: GetTownCharacterImageHandler = async ({ params }, res) => {
        const { id } = validateData(params, idSchema);
        const { bytes, contentType } = await this.townCharactersFacade.getImage({ id });
        res.type(contentType).set({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).send(bytes);
    };

    saveImage: SaveTownCharacterImageHandler = async ({ params, body, headers }, res) => {
        const { id } = validateData(params, idSchema);
        const mediaType = headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
        if (mediaType !== CHARACTER_IMAGE_TYPE) {
            throw new ApiError(415, API_ERROR.unsupportedCharacterImageType, "Solo se admiten imágenes WebP");
        }

        const image = validateData({ bytes: body, contentType: mediaType }, CharacterImagesSchema.getUploadSchema());
        await this.townCharactersFacade.saveImage({ id, ...image });
        res.status(204).end();
    };

    delete: DeleteTownCharacterHandler = async ({ user: authUser, params }, res) => {
        const { id } = validateData(params, idSchema);
        res.json(await this.townCharactersFacade.delete({ authUser, id }));
    };

    updateInteraction: UpdateTownCharacterInteractionHandler = async ({ user: authUser, params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, UserCharacterInteractionsSchema.getUpdateSchema());
        res.json(await this.townCharactersFacade.updateInteraction({ authUser, id, data }));
    };
}
