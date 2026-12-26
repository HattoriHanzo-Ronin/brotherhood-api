import { z } from "zod";
import ZodUtils from "../../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, format } } = ZodUtils;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;
const FORUM_PAGE_SCHEMA = z.object({
    page: z.string(typeRequired).regex(POSITIVE_INTEGER_PATTERN, format).transform(Number).pipe(z.int().max(1_000_000)).default(1),
    limit: z.string(typeRequired).regex(POSITIVE_INTEGER_PATTERN, format).transform(Number).pipe(z.int().max(100)).default(20)
});

export default FORUM_PAGE_SCHEMA;
