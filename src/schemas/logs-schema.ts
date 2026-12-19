import { z } from "zod";
import { LOG_LEVELS, LOG_PAGE_SIZE, LOG_SERVICE } from "../config/log-services.js";
import utcLogDateSchema from "./common/utc-log-date-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { invalidEnum, typeRequired } } = ZodUtils;
const LOG_QUERY_SCHEMA = z.object({
    service: z.literal(LOG_SERVICE).optional(),
    date: utcLogDateSchema.optional(),
    page: z.string(typeRequired)
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.number().int().min(1).max(Math.floor(Number.MAX_SAFE_INTEGER / LOG_PAGE_SIZE)))
        .optional(),
    level: z.enum(LOG_LEVELS, invalidEnum(Object.values(LOG_LEVELS))).optional()
}).refine(
    ({ date, page, level }) => date !== undefined || (page === undefined && level === undefined),
    "Debe indicar la fecha para filtrar o paginar los registros"
);

export default LOG_QUERY_SCHEMA;
