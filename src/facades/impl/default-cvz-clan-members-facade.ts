import type CvzClanMembersFacade from "../cvz-clan-members-facade.js";
import type { CvzClanMembersFacadeDependencies } from "../../types/cvz-clan-members/default-cvz-clan-members-facade.js";
import type { CreateCvzClanMemberFacadeParams, UpdateCvzClanMemberFacadeParams } from "../../types/cvz-clan-members/cvz-clan-members-facade.js";

/**
 * Default clan members facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzClanMembersFacade<Transaction> implements CvzClanMembersFacade {
    constructor(private readonly dependencies: CvzClanMembersFacadeDependencies<Transaction>) {}

    create({ member }: CreateCvzClanMemberFacadeParams) {
        const { cvzClanMembersService, dataVersionsFacade, socketNotificationsPublisher, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const result = await cvzClanMembersService.create({ member, clientTx });
            const versions = await dataVersionsFacade.getChanged({ clientTx });
            await socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return result;
        });
    }

    update({ userId, data }: UpdateCvzClanMemberFacadeParams) {
        const { cvzClanMembersService, dataVersionsFacade, socketNotificationsPublisher, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const result = await cvzClanMembersService.update({ userId, data, clientTx });
            const versions = await dataVersionsFacade.getChanged({ clientTx });
            await socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return result;
        });
    }
}
