import { z } from "zod";
import idSchema from "./common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * Squad cat skin validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class SquadCatSkinsSchema {
    private static readonly CREATE_SCHEMA = z.strictObject({
        cat_id: idSchema.shape.id.transform((id) => id.toLowerCase()),
        name: z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max")).refine((name) => !name.includes("\0"), format),
        attack_percentage: z.number(typeRequired).min(0).max(999.99).multipleOf(0.01)
    });
    private static readonly UPDATE_SCHEMA = SquadCatSkinsSchema.CREATE_SCHEMA.omit({ cat_id: true }).partial().refine(
        (data) => Object.keys(data).length > 0, "Debe enviar al menos un campo"
    );

    /**
     * Returns the skin creation schema
     *
     * @returns Skin creation schema
     */
    static getCreateSchema(): typeof SquadCatSkinsSchema.CREATE_SCHEMA {
        return SquadCatSkinsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the skin update schema
     *
     * @returns Partial skin update schema
     */
    static getUpdateSchema(): typeof SquadCatSkinsSchema.UPDATE_SCHEMA {
        return SquadCatSkinsSchema.UPDATE_SCHEMA;
    }
}
