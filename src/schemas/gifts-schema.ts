import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format } } = ZodUtils;

/**
 * Shared gift validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class GiftsSchema {
    private static readonly CREATE_SCHEMA = z.strictObject({
        name: z.string(typeRequired).trim().min(1, emptyString).refine((name) => !name.includes("\0"), format),
        gems: z.int32(typeRequired).nullable().default(null),
        gold: z.int32(typeRequired).nullable().default(null)
    });
    private static readonly UPDATE_SCHEMA = z.strictObject({
        name: GiftsSchema.CREATE_SCHEMA.shape.name.optional(),
        gems: z.int32(typeRequired).nullable().optional(),
        gold: z.int32(typeRequired).nullable().optional()
    }).refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");

    /**
     * Returns the shared gift creation schema
     *
     * @returns Gift creation schema
     */
    static getCreateSchema(): typeof GiftsSchema.CREATE_SCHEMA {
        return GiftsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the shared gift update schema
     *
     * @returns Gift update schema
     */
    static getUpdateSchema(): typeof GiftsSchema.UPDATE_SCHEMA {
        return GiftsSchema.UPDATE_SCHEMA;
    }
}
