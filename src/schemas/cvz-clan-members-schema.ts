import { z } from "zod";

/**
 * Clan member validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class CvzClanMembersSchema {
    private static readonly COUNTER = z.union([z.int().nonnegative(), z.string().regex(/^(0|[1-9]\d{0,18})$/)])
        .transform(String).refine((value) => BigInt(value) <= 9223372036854775807n, "Valor fuera de rango");
    private static readonly DATA_SCHEMA = z.strictObject({
        experience_contributed: CvzClanMembersSchema.COUNTER,
        is_officer: z.boolean(),
        max_wave: z.int32().nonnegative(),
        max_power: CvzClanMembersSchema.COUNTER
    });
    private static readonly CREATE_SCHEMA = CvzClanMembersSchema.DATA_SCHEMA.extend({
        user_id: z.uuid(),
        experience_contributed: CvzClanMembersSchema.COUNTER.default("0"),
        is_officer: z.boolean().default(false),
        max_wave: z.int32().nonnegative().default(0),
        max_power: CvzClanMembersSchema.COUNTER.default("0")
    });
    private static readonly UPDATE_SCHEMA = CvzClanMembersSchema.DATA_SCHEMA.partial()
        .refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");

    /**
     * Returns the membership creation schema
     *
     * @returns Creation schema
     */
    static getCreateSchema(): typeof CvzClanMembersSchema.CREATE_SCHEMA {
        return CvzClanMembersSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the progression update schema
     *
     * @returns Update schema
     */
    static getUpdateSchema(): typeof CvzClanMembersSchema.UPDATE_SCHEMA {
        return CvzClanMembersSchema.UPDATE_SCHEMA;
    }
}
