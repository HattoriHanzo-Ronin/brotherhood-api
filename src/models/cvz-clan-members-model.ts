import type { CvzClanMember, CreateCvzClanMemberParams, UpdateCvzClanMemberParams } from "../types/cvz-clan-members/cvz-clan-members-model.js";

export default interface CvzClanMembersModel<Transaction> {
    /**
     * Creates clan membership data
     *
     * @param params.member User identifier and clan progression
     * @param params.clientTx Transaction client
     * @returns Created membership
     */
    insert(params: CreateCvzClanMemberParams<Transaction>): Promise<CvzClanMember>;

    /**
     * Updates clan progression
     *
     * @param params.userId Member user identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated membership or null when absent
     */
    update(params: UpdateCvzClanMemberParams<Transaction>): Promise<CvzClanMember | null>;
}
