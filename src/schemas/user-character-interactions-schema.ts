import { z, type RefinementCtx } from "zod";
import type { UserCharacterInteractionData } from "../types/user-character-interactions/user-character-interactions-model.js";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { format } } = ZodUtils;

/**
 * User character interaction validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class UserCharacterInteractionsSchema {
    private static readonly DATE_SCHEMA = z.iso.date(format);
    private static readonly INTERACTION_SCHEMA = ZodUtils.withSuperRefine(
        z.strictObject({
            last_gift_date: UserCharacterInteractionsSchema.DATE_SCHEMA.optional(),
            last_talk_date: UserCharacterInteractionsSchema.DATE_SCHEMA.optional()
        }),
        UserCharacterInteractionsSchema.cases
    );

    /**
     * Returns the schema for updating the user's interaction dates
     *
     * @returns Interaction dates schema
     */
    static getUpdateSchema(): typeof UserCharacterInteractionsSchema.INTERACTION_SCHEMA {
        return UserCharacterInteractionsSchema.INTERACTION_SCHEMA;
    }

    private static cases({ last_gift_date, last_talk_date }: UserCharacterInteractionData, ctx: RefinementCtx): void {
        const today = new Date().toISOString().slice(0, 10);
        ZodUtils.handleValidationIssues(
            [
                {
                    condition: last_gift_date === undefined && last_talk_date === undefined,
                    path: [],
                    message: "Debe enviar al menos una fecha"
                },
                {
                    condition: last_gift_date !== undefined && last_gift_date !== today,
                    path: ["last_gift_date"],
                    message: "La fecha debe corresponder al día de hoy"
                },
                {
                    condition: last_talk_date !== undefined && last_talk_date !== today,
                    path: ["last_talk_date"],
                    message: "La fecha debe corresponder al día de hoy"
                }
            ],
            ctx
        );
    }
}
