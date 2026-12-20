import idSchema from "./common/id-schema.js";
import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format } } = ZodUtils;

/**
 * Town character validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class TownCharactersSchema {
    private static readonly NAME_SCHEMA = z.string(typeRequired).trim().min(1, emptyString)
        .refine((name) => !name.includes("\0"), format);
    private static readonly GIFT_SCHEMA = z.strictObject({
        gift_id: idSchema.shape.id.transform((id) => id.toLowerCase()),
        friendship_points: z.int32(typeRequired)
    });
    private static readonly GIFTS_SCHEMA = z.array(TownCharactersSchema.GIFT_SCHEMA, typeRequired).refine(
        (gifts) => new Set(gifts.map(({ gift_id }) => gift_id)).size === gifts.length,
        "Los regalos deben ser únicos"
    );
    private static readonly GIFT_POINTS_SCHEMA = z.strictObject({ friendship_points: z.int32(typeRequired) });
    private static readonly GIFT_RELATION_SCHEMA = z.object({ id: idSchema.shape.id, giftId: idSchema.shape.id });
    private static readonly CREATE_SCHEMA = z.object({
        name: TownCharactersSchema.NAME_SCHEMA,
        event_id: idSchema.shape.id.transform((id) => id.toLowerCase()).nullable().optional(),
        gifts: TownCharactersSchema.GIFTS_SCHEMA
    });
    private static readonly UPDATE_SCHEMA = TownCharactersSchema.CREATE_SCHEMA.partial().refine(
        ({ name, gifts, event_id }) => name !== undefined || gifts !== undefined || event_id !== undefined,
        "Debe enviar al menos un campo"
    );

    /**
     * Returns the schema for creating a character with its gifts
     *
     * @returns Character creation schema
     */
    static getCreateSchema(): typeof TownCharactersSchema.CREATE_SCHEMA {
        return TownCharactersSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the schema for updating a character or its gifts
     *
     * @returns Character update schema
     */
    static getUpdateSchema(): typeof TownCharactersSchema.UPDATE_SCHEMA {
        return TownCharactersSchema.UPDATE_SCHEMA;
    }

    /**
     * Returns the schema for correcting relation points
     *
     * @returns Character gift points schema
     */
    static getGiftPointsSchema(): typeof TownCharactersSchema.GIFT_POINTS_SCHEMA {
        return TownCharactersSchema.GIFT_POINTS_SCHEMA;
    }

    /**
     * Returns the identifiers of a character and gift relation
     *
     * @returns Relation route schema
     */
    static getGiftRelationSchema(): typeof TownCharactersSchema.GIFT_RELATION_SCHEMA {
        return TownCharactersSchema.GIFT_RELATION_SCHEMA;
    }

    /**
     * Returns the schema for adding an existing gift to a character
     *
     * @returns Gift relation creation schema
     */
    static getGiftSchema(): typeof TownCharactersSchema.GIFT_SCHEMA {
        return TownCharactersSchema.GIFT_SCHEMA;
    }
}
