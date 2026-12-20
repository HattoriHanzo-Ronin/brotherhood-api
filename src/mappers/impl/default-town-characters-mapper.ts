import type { TownCharacterResponse } from "../../types/town-characters/town-characters-facade.js";
import type { CharacterGiftDetails, TownCharacterGiftsMapperParams, TownCharactersMapperParams } from "../../types/town-characters/town-characters-mapper.js";
import type { TownCharacter } from "../../types/town-characters/town-characters-model.js";

/**
 * Default town characters mapper
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultTownCharactersMapper {
    static giftToDomain({ id, name, friendship_points, gems, gold }: CharacterGiftDetails) {
        return { id, name, friendship_points, gems, gold };
    }

    static charactersToDomain({ characters, gifts, characterGifts, interactions }: TownCharactersMapperParams) {
        const giftsByCharacter = DefaultTownCharactersMapper.groupGifts(DefaultTownCharactersMapper.giftsToDomain({ gifts, characterGifts }));
        const interactionsByCharacter = new Map(interactions.map(({ character_id, ...interaction }) => [character_id, interaction]));
        return characters.map(({ id, name, event_id, event }) => {
            return { id, name, event_id, event, gifts: giftsByCharacter.get(id) ?? [], interaction: interactionsByCharacter.get(id) ?? null };
        });
    }

    static giftsToDomain({ gifts, characterGifts }: TownCharacterGiftsMapperParams) {
        const giftsById = new Map(gifts.map((gift) => [gift.id, gift]));
        return characterGifts.map((relation) => {
            const gift = giftsById.get(relation.gift_id);
            if (!gift) {
                throw new Error(`Missing shared gift: ${relation.gift_id}`);
            }

            return { ...gift, ...relation };
        });
    }

    private static groupGifts(gifts: CharacterGiftDetails[]): Map<TownCharacter["id"], TownCharacterResponse["gifts"]> {
        const giftsByCharacter = new Map<TownCharacter["id"], TownCharacterResponse["gifts"]>();
        for (const gift of gifts) {
            const { character_id } = gift;
            const characterGifts = giftsByCharacter.get(character_id) ?? [];
            characterGifts.push(DefaultTownCharactersMapper.giftToDomain(gift));
            giftsByCharacter.set(character_id, characterGifts);
        }

        return giftsByCharacter;
    }
}
