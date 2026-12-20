import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * CVZ event validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class CvzEventsSchema {
    private static readonly FIELDS_SCHEMA = z.object({
        name: z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max")).refine((name) => !name.includes("\0"), format),
        start_date: z.iso.date(format),
        end_date: z.iso.date(format)
    });
    private static readonly CREATE_SCHEMA = CvzEventsSchema.FIELDS_SCHEMA.refine(
        ({ start_date, end_date }) => start_date <= end_date,
        { message: "La fecha final debe ser igual o posterior a la inicial", path: ["end_date"] }
    );
    private static readonly UPDATE_SCHEMA = CvzEventsSchema.FIELDS_SCHEMA.partial().refine(
        (data) => Object.keys(data).length > 0, "Debe enviar al menos un campo"
    );

    /**
     * Returns the event creation schema
     *
     * @returns Event creation schema
     */
    static getCreateSchema(): typeof CvzEventsSchema.CREATE_SCHEMA {
        return CvzEventsSchema.CREATE_SCHEMA;
    }

    /**
     * Returns the event update schema
     *
     * @returns Event update schema
     */
    static getUpdateSchema(): typeof CvzEventsSchema.UPDATE_SCHEMA {
        return CvzEventsSchema.UPDATE_SCHEMA;
    }
}
