import type { CvzClanMember } from "../types/cvz-clan-members/cvz-clan-members-model.js";
import type { CreateCvzClanMemberFacadeParams, UpdateCvzClanMemberFacadeParams } from "../types/cvz-clan-members/cvz-clan-members-facade.js";

export default interface CvzClanMembersFacade {
    /**
     * Creates a member and publishes the committed users version
     *
     * @param params.member User identifier and clan progression
     * @returns Created membership
     */
    create(params: CreateCvzClanMemberFacadeParams): Promise<CvzClanMember>;

    /**
     * Updates a member and publishes the committed users version
     *
     * @param params.userId Member user identifier
     * @param params.data Fields to update
     * @returns Updated membership
     */
    update(params: UpdateCvzClanMemberFacadeParams): Promise<CvzClanMember>;
}
