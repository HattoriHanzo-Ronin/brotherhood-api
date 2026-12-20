import idSchema from "./common/id-schema.js";
import { z } from "zod";
import SQUAD_CAT_RARITY from "../config/squad-cats.js";
import ZodUtils from "../utils/zod-utils.js";
import SquadCatSkillsSchema from "./squad-cat-skills-schema.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length, invalidEnum } } = ZodUtils;

/**
 * Squad cat validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class SquadCatsSchema {
    private static readonly CREATE_SCHEMA = z.object({
        name: z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max"))
            .refine((name) => !name.includes("\0"), format),
        event_id: idSchema.shape.id.transform((id) => id.toLowerCase()).nullable().optional(),
        rarity: ZodUtils.zodEnumIgnoreCase(z.enum(SQUAD_CAT_RARITY, invalidEnum(Object.values(SQUAD_CAT_RARITY))), typeRequired),
        attack: z.int32(typeRequired),
        attack_speed: z.number(typeRequired).min(-9999.99).max(9999.99).multipleOf(0.01),
        critical_chance: z.number(typeRequired).min(-999.99).max(999.99).multipleOf(0.01),
        attack_range: z.int32(typeRequired),
        skills: SquadCatSkillsSchema.getListSchema()
    });
    private static readonly UPDATE_SCHEMA = SquadCatsSchema.CREATE_SCHEMA.partial().refine(
        (data) => Object.keys(data).length > 0,
        "Debe enviar al menos un campo"
    );

    /**
     * Returns the schema for creating a cat with its skills
     *
     * @returns Cat creation schema
     */
    static getCreateSchema(): typeof SquadCatsSchema.CREATE_SCHEMA {
        return SquadCatsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the schema for updating cat data or its skill list
     *
     * @returns Cat update schema
     */
    static getUpdateSchema(): typeof SquadCatsSchema.UPDATE_SCHEMA {
        return SquadCatsSchema.UPDATE_SCHEMA;
    }
}
