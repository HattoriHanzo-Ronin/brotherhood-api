import { USER_ROLE } from "../../config/constants.js";
import ApiError from "../../utils/error/api-error.js";
import API_ERROR from "../../config/errors.js";
import type { CharacterGiftResponse } from "../../types/character-gifts/character-gifts-model.js";
import LOG_EVENT from "../../config/log-events.js";
import Logger from "../../utils/logger/logger.js";
import type { SaveCharacterImageParams } from "../../types/character-images/character-images-service.js";
import type { TownCharacterId } from "../../types/town-characters/town-characters-model.js";
import type TownCharactersFacade from "../town-characters-facade.js";
import type { SaveTownCharacterGiftsParams, TownCharactersFacadeDependencies } from "../../types/town-characters/default-town-characters-facade.js";
import type { UpdateTownCharacterInteractionParams, AddTownCharacterGiftParams, UpdateTownCharacterGiftParams, CreateTownCharacterFacadeParams, DeleteTownCharacterFacadeParams, GetTownCharactersParams, UpdateTownCharacterFacadeParams } from "../../types/town-characters/town-characters-facade.js";

const { giftNotFound } = API_ERROR;

/**
 * Default town characters facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultTownCharactersFacade<Transaction> implements TownCharactersFacade {
    private static readonly LOGGER = Logger.getLogger(DefaultTownCharactersFacade);

    constructor(private readonly dependencies: TownCharactersFacadeDependencies<Transaction>) {}

    async getAll({ authUser }: GetTownCharactersParams) {
        const {
            readSnapshot, townCharactersService, characterGiftsService, giftsService, userCharacterInteractionsService, townCharactersMapper
        } = this.dependencies;
        const { characters, gifts, characterGifts, interactions } = await readSnapshot(async (clientTx) => {
            const characters = await townCharactersService.getAll({ clientTx });
            const characterIds = characters.map(({ id }) => id);
            const characterGifts = await characterGiftsService.getByCharacters({ characterIds, clientTx });
            const gifts = await giftsService.getByIds({ clientTx, giftIds: characterGifts.map(({ gift_id }) => gift_id) });
            const interactions = authUser?.roles.includes(USER_ROLE.cvz)
                ? await userCharacterInteractionsService.getByCharacters({ userId: authUser.id, characterIds, clientTx })
                : [];
            return { characters, gifts, characterGifts, interactions };
        });
        return townCharactersMapper.charactersToDomain({ characters, gifts, characterGifts, interactions });
    }

    async create({ character: { name, gifts, event_id } }: CreateTownCharacterFacadeParams) {
        const { townCharactersService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const character = await townCharactersService.create({ clientTx, character: { name, event_id } });
            const savedGifts = await this.saveGifts({ clientTx, characterId: character.id, gifts, replace: false });
            return { ...character, gifts: savedGifts };
        });
    }

    async update({ id, data: { name, gifts, event_id } }: UpdateTownCharacterFacadeParams) {
        const { townCharactersService, characterGiftsService, giftsService, townCharactersMapper, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const character = await townCharactersService.update({ clientTx, id, data: { name, event_id } });
            if (gifts !== undefined) {
                return { ...character, gifts: await this.saveGifts({ clientTx, characterId: id, gifts, replace: true }) };
            }

            const characterGifts = await characterGiftsService.getByCharacters({ clientTx, characterIds: [id] });
            const sharedGifts = await giftsService.getByIds({ clientTx, giftIds: characterGifts.map(({ gift_id }) => gift_id) });
            return { ...character, gifts: townCharactersMapper.giftsToDomain({ gifts: sharedGifts, characterGifts }).map(townCharactersMapper.giftToDomain) };
        });
    }

    getImage({ id }: TownCharacterId) {
        const { townCharactersService, characterImagesService, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            const character = await townCharactersService.getById({ id, clientTx });
            return characterImagesService.get(character);
        });
    }

    saveImage({ id, bytes, contentType }: SaveCharacterImageParams) {
        const { townCharactersService, characterImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const character = await townCharactersService.getById({ id, clientTx, lock: true });
            await characterImagesService.save({ ...character, bytes, contentType });
        });
    }

    async delete({ id }: DeleteTownCharacterFacadeParams) {
        const { townCharactersService, characterImagesService, tx } = this.dependencies;
        const deleted = await tx((clientTx) => townCharactersService.delete({ clientTx, id }));
        try {
            await characterImagesService.delete(deleted);
        } catch (error) {
            DefaultTownCharactersFacade.LOGGER.error({
                event: LOG_EVENT.characterImageCleanupFailed,
                message: "Failed to remove the image of a deleted character",
                context: `Character: ${deleted.id}`,
                error
            });
        }

        return deleted;
    }

    async updateGiftPoints({ id, giftId, friendship_points }: UpdateTownCharacterGiftParams) {
        const { townCharactersService, characterGiftsService, giftsService, townCharactersMapper, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const character = await townCharactersService.getById({ id, clientTx });
            const relation = await characterGiftsService.updatePoints({ clientTx, characterId: character.id, giftId, friendship_points });
            const gifts = await giftsService.getByIds({ clientTx, giftIds: [relation.gift_id] });
            const [gift] = townCharactersMapper.giftsToDomain({ gifts, characterGifts: [relation] });
            if (!gift) {
                throw new Error(`Missing shared gift: ${relation.gift_id}`);
            }

            return townCharactersMapper.giftToDomain(gift);
        });
    }

    addGift({ id, gift }: AddTownCharacterGiftParams) {
        const { townCharactersService, giftsService, characterGiftsService, townCharactersMapper, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const character = await townCharactersService.getById({ id, clientTx, lock: true });
            const gifts = await giftsService.getByIds({ clientTx, giftIds: [gift.gift_id], lock: true });
            const [sharedGift] = gifts;
            if (!sharedGift) {
                throw new ApiError(404, giftNotFound, "El regalo no existe");
            }

            const relation = await characterGiftsService.create({
                clientTx,
                characterGift: { character_id: character.id, gift_id: sharedGift.id, friendship_points: gift.friendship_points }
            });
            return townCharactersMapper.giftToDomain({ ...sharedGift, ...relation });
        });
    }

    updateInteraction({ authUser: { id: userId }, id, data }: UpdateTownCharacterInteractionParams) {
        const { userCharacterInteractionsService, tx } = this.dependencies;
        return tx((clientTx) => userCharacterInteractionsService.upsert({ clientTx, userId, characterId: id, data }));
    }

    private async saveGifts({ clientTx, characterId, gifts, replace }: SaveTownCharacterGiftsParams<Transaction>): Promise<CharacterGiftResponse[]> {
        const { giftsService, characterGiftsService, townCharactersMapper } = this.dependencies;
        const sharedGifts = await giftsService.getByIds({ clientTx, giftIds: gifts.map(({ gift_id }) => gift_id), lock: true });
        if (sharedGifts.length !== gifts.length) {
            throw new ApiError(404, giftNotFound, "Uno de los regalos no existe");
        }

        const params = { clientTx, characterId, gifts };
        const characterGifts = replace
            ? await characterGiftsService.replace(params)
            : await characterGiftsService.createMany(params);
        return townCharactersMapper.giftsToDomain({ gifts: sharedGifts, characterGifts }).map(townCharactersMapper.giftToDomain);
    }
}
