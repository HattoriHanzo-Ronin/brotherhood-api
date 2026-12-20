import { SOCKET_ENTITY } from "../../config/constants.js";
import type GiftsFacade from "../gifts-facade.js";
import type { GiftsFacadeDependencies } from "../../types/gifts/default-gifts-facade.js";
import type { GiftId } from "../../types/gifts/gifts-model.js";
import type { CreateGiftFacadeParams, UpdateGiftFacadeParams } from "../../types/gifts/gifts-facade.js";

/**
 * Default shared gifts facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultGiftsFacade<Transaction> implements GiftsFacade {
    constructor(private readonly dependencies: GiftsFacadeDependencies<Transaction>) {}

    getAll() {
        const { giftsService, dataVersionsFacade, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            const { version } = await dataVersionsFacade.getById({ id: SOCKET_ENTITY.gifts, clientTx });
            const data = await giftsService.getAll({ clientTx });
            return { version, data };
        });
    }

    create({ gift }: CreateGiftFacadeParams) {
        const { giftsService, dataVersionsFacade, socketNotificationsPublisher, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const result = await giftsService.create({ gift, clientTx });
            const versions = await dataVersionsFacade.getChanged({ clientTx });
            await socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return result;
        });
    }

    update({ id, data }: UpdateGiftFacadeParams) {
        const { giftsService, dataVersionsFacade, socketNotificationsPublisher, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const result = await giftsService.update({ id, data, clientTx });
            const versions = await dataVersionsFacade.getChanged({ clientTx });
            await socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return result;
        });
    }

    delete({ id }: GiftId) {
        const { giftsService, dataVersionsFacade, socketNotificationsPublisher, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const result = await giftsService.delete({ id, clientTx });
            const versions = await dataVersionsFacade.getChanged({ clientTx });
            await socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return result;
        });
    }
}
