import ApiError from "../../utils/error/api-error.js";
import API_ERROR from "../../config/errors.js";
import type CharacterGiftsService from "../character-gifts-service.js";
import type { CharacterGiftsServiceDependencies } from "../../types/character-gifts/default-character-gifts-service.js";
import type { CreateCharacterGiftParams, UpdateCharacterGiftPointsParams, CharacterGiftsByCharactersParams, SaveCharacterGiftsParams } from "../../types/character-gifts/character-gifts-model.js";

const { characterGiftNotFound, characterGiftAlreadyExists } = API_ERROR;

/**
 * Default character gifts service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCharacterGiftsService<Transaction> implements CharacterGiftsService<Transaction> {
    private readonly characterGiftsModel: CharacterGiftsServiceDependencies<Transaction>["characterGiftsModel"];

    constructor({ characterGiftsModel }: CharacterGiftsServiceDependencies<Transaction>) {
        this.characterGiftsModel = characterGiftsModel;
    }

    getByCharacters(params: CharacterGiftsByCharactersParams<Transaction>) {
        return this.characterGiftsModel.getByCharacters(params);
    }

    async createMany({ clientTx, characterId, gifts }: SaveCharacterGiftsParams<Transaction>) {
        if (!gifts.length) {
            return [];
        }

        return this.characterGiftsModel.upsertMany({
            clientTx,
            gifts: gifts.map((gift) => ({ ...gift, character_id: characterId }))
        });
    }

    async replace({ clientTx, characterId, gifts }: SaveCharacterGiftsParams<Transaction>) {
        await this.characterGiftsModel.deleteMissing({ clientTx, characterId, giftIds: gifts.map(({ gift_id }) => gift_id) });
        return this.createMany({ clientTx, characterId, gifts });
    }

    async updatePoints(params: UpdateCharacterGiftPointsParams<Transaction>) {
        const relation = await this.characterGiftsModel.updatePoints(params);
        if (!relation) {
            throw new ApiError(404, characterGiftNotFound, "El personaje no tiene asociado ese regalo");
        }

        return relation;
    }

    async create(params: CreateCharacterGiftParams<Transaction>) {
        const relation = await this.characterGiftsModel.insert(params);
        if (!relation) {
            throw new ApiError(409, characterGiftAlreadyExists, "El personaje ya tiene asociado ese regalo");
        }

        return relation;
    }
}
