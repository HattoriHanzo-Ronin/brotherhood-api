import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";
import ForumPostsSchema from "./forum-posts-schema.js";
import idSchema from "./common/id-schema.js";
import forumPageSchema from "./common/forum-page-schema.js";
import FORUM_THREAD_SORT from "../config/forum.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * Forum threads validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumThreadsSchema {
    private static readonly FIELDS_SCHEMA = z.strictObject({
        category_id: idSchema.shape.id,
        title: z.string(typeRequired).trim().min(1, emptyString).max(200, length(200, "max")).refine((value) => !value.includes("\0"), format),
        content: ForumPostsSchema.getCreateSchema().shape.content
    });
    private static readonly CREATE_SCHEMA = ForumThreadsSchema.FIELDS_SCHEMA;
    private static readonly UPDATE_SCHEMA = ForumThreadsSchema.FIELDS_SCHEMA.omit({ content: true })
        .extend({ is_locked: z.boolean(typeRequired) }).partial()
        .refine((data) => Object.keys(data).length > 0, "Debe enviar al menos un campo");
    private static readonly QUERY_SCHEMA = z.strictObject({
        category_id: idSchema.shape.id.optional(),
        search: z.string(typeRequired).trim().max(200, length(200, "max")).refine((value) => !value.includes("\0"), format).optional(),
        ...forumPageSchema.shape,
        sort: z.enum(FORUM_THREAD_SORT).default(FORUM_THREAD_SORT.latestActivity)
    });

    /**
     * Returns the forum threads creation schema
     *
     * @returns Creation schema
     */
    static getCreateSchema(): typeof ForumThreadsSchema.CREATE_SCHEMA {
        return ForumThreadsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the forum threads update schema
     *
     * @returns Update schema
     */
    static getUpdateSchema(): typeof ForumThreadsSchema.UPDATE_SCHEMA {
        return ForumThreadsSchema.UPDATE_SCHEMA;
    }

    /**
     * Returns the forum threads listing query schema
     *
     * @returns Listing query schema
     */
    static getQuerySchema(): typeof ForumThreadsSchema.QUERY_SCHEMA {
        return ForumThreadsSchema.QUERY_SCHEMA;
    }
}
