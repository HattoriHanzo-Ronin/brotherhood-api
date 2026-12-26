import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";
import idSchema from "./common/id-schema.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * Forum categories validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumCategoriesSchema {
    private static readonly NAME_SCHEMA = z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max")).refine((value) => !value.includes("\0"), format);
    private static readonly FIELDS_SCHEMA = z.strictObject({
        group_id: idSchema.shape.id,
        name: ForumCategoriesSchema.NAME_SCHEMA,
        description: z.string(typeRequired).refine((value) => !value.includes("\0"), format).nullable(),
        position: z.int32(typeRequired),
        admin_only_threads: z.boolean(typeRequired)
    });
    private static readonly CREATE_SCHEMA = ForumCategoriesSchema.FIELDS_SCHEMA.extend({ description: ForumCategoriesSchema.FIELDS_SCHEMA.shape.description.default(null), admin_only_threads: z.boolean(typeRequired).default(false) });
    private static readonly UPDATE_SCHEMA = ForumCategoriesSchema.FIELDS_SCHEMA.partial().refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
    private static readonly QUERY_SCHEMA = z.strictObject({ group_id: idSchema.shape.id.optional() });

    /**
     * Returns the forum categories creation schema
     *
     * @returns Creation schema
     */
    static getCreateSchema(): typeof ForumCategoriesSchema.CREATE_SCHEMA {
        return ForumCategoriesSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the forum categories update schema
     *
     * @returns Update schema
     */
    static getUpdateSchema(): typeof ForumCategoriesSchema.UPDATE_SCHEMA {
        return ForumCategoriesSchema.UPDATE_SCHEMA;
    }

    /**
     * Returns the forum categories listing query schema
     *
     * @returns Listing query schema
     */
    static getQuerySchema(): typeof ForumCategoriesSchema.QUERY_SCHEMA {
        return ForumCategoriesSchema.QUERY_SCHEMA;
    }
}
