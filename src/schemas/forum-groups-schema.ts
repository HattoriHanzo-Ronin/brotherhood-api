import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * Forum groups validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumGroupsSchema {
    private static readonly NAME_SCHEMA = z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max")).refine((value) => !value.includes("\0"), format);
    private static readonly FIELDS_SCHEMA = z.strictObject({
        name: ForumGroupsSchema.NAME_SCHEMA,
        position: z.int32(typeRequired)
    });
    private static readonly CREATE_SCHEMA = ForumGroupsSchema.FIELDS_SCHEMA;
    private static readonly UPDATE_SCHEMA = ForumGroupsSchema.FIELDS_SCHEMA.partial().refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");

    /**
     * Returns the forum groups creation schema
     *
     * @returns Creation schema
     */
    static getCreateSchema(): typeof ForumGroupsSchema.CREATE_SCHEMA {
        return ForumGroupsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the forum groups update schema
     *
     * @returns Update schema
     */
    static getUpdateSchema(): typeof ForumGroupsSchema.UPDATE_SCHEMA {
        return ForumGroupsSchema.UPDATE_SCHEMA;
    }
}
