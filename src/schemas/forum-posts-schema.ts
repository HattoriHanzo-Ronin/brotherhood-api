import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";
import idSchema from "./common/id-schema.js";
import forumPageSchema from "./common/forum-page-schema.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format } } = ZodUtils;

/**
 * Forum posts validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class ForumPostsSchema {
    private static readonly FIELDS_SCHEMA = z.strictObject({
        thread_id: idSchema.shape.id,
        content: z.string(typeRequired).trim().min(1, emptyString).refine((value) => !value.includes("\0"), format)
    });
    private static readonly CREATE_SCHEMA = ForumPostsSchema.FIELDS_SCHEMA;
    private static readonly UPDATE_SCHEMA = ForumPostsSchema.FIELDS_SCHEMA.pick({ content: true });
    private static readonly QUERY_SCHEMA = z.strictObject({ thread_id: idSchema.shape.id, ...forumPageSchema.shape });

    /**
     * Returns the forum posts creation schema
     *
     * @returns Creation schema
     */
    static getCreateSchema(): typeof ForumPostsSchema.CREATE_SCHEMA {
        return ForumPostsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the forum posts update schema
     *
     * @returns Update schema
     */
    static getUpdateSchema(): typeof ForumPostsSchema.UPDATE_SCHEMA {
        return ForumPostsSchema.UPDATE_SCHEMA;
    }

    /**
     * Returns the forum posts listing query schema
     *
     * @returns Listing query schema
     */
    static getQuerySchema(): typeof ForumPostsSchema.QUERY_SCHEMA {
        return ForumPostsSchema.QUERY_SCHEMA;
    }
}
