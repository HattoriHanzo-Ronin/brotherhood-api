import { describe, expect, it, vi } from "vitest";
import DefaultGiftsFacade from "../../src/facades/impl/default-gifts-facade.js";
import type { GiftsFacadeDependencies } from "../../src/types/gifts/default-gifts-facade.js";

const CLIENT_TX = { id: "gifts-transaction" };
const GIFT = { id: "gift-1", name: "Apple", gems: null, gold: 4 };
const VERSION = "9223372036854775807";

function createFacade(): { facade: DefaultGiftsFacade<typeof CLIENT_TX>; dependencies: GiftsFacadeDependencies<typeof CLIENT_TX> } {
    const dependencies: GiftsFacadeDependencies<typeof CLIENT_TX> = {
        giftsService: {
            getAll: vi.fn(async () => [GIFT]),
            getByIds: vi.fn(async () => [GIFT]),
            create: vi.fn(async () => GIFT),
            update: vi.fn(async () => GIFT),
            delete: vi.fn(async () => ({ id: GIFT.id }))
        },
        dataVersionsFacade: {
            getById: vi.fn(async () => ({ version: VERSION })),
            getChanged: vi.fn(async () => ({ gifts: VERSION }))
        },
        socketNotificationsPublisher: { publish: vi.fn(async () => {}) },
        readSnapshot: vi.fn(async (callback) => callback(CLIENT_TX)),
        tx: vi.fn(async (callback) => callback(CLIENT_TX))
    };
    return { facade: new DefaultGiftsFacade(dependencies), dependencies };
}

describe("DefaultGiftsFacade", () => {
    it("reads the catalog and its version through the same snapshot without losing bigint precision", async () => {
        const { facade, dependencies } = createFacade();
        await expect(facade.getAll()).resolves.toEqual({ version: VERSION, data: [GIFT] });
        expect(dependencies.readSnapshot).toHaveBeenCalledOnce();
        expect(dependencies.dataVersionsFacade.getById).toHaveBeenCalledWith({ id: "gifts", clientTx: CLIENT_TX });
        expect(dependencies.giftsService.getAll).toHaveBeenCalledWith({ clientTx: CLIENT_TX });
    });

    it.each(["create", "update", "delete"] as const)("publishes the database version through the %s transaction", async (operation) => {
        const { facade, dependencies } = createFacade();
        if (operation === "create") {
            await facade.create({ gift: GIFT });
        }

        if (operation === "update") {
            await facade.update({ id: GIFT.id, data: { gold: 8 } });
        }

        if (operation === "delete") {
            await facade.delete({ id: GIFT.id });
        }

        expect(dependencies.tx).toHaveBeenCalledOnce();
        expect(dependencies.dataVersionsFacade.getChanged).toHaveBeenCalledWith({ clientTx: CLIENT_TX });
        expect(dependencies.socketNotificationsPublisher.publish).toHaveBeenCalledWith({ clientTx: CLIENT_TX, event: { versions: { gifts: VERSION } } });
        expect(dependencies.giftsService[operation]).toHaveBeenCalledBefore(vi.mocked(dependencies.dataVersionsFacade.getChanged));
    });

    it("propagates publication failures so the write transaction can roll back", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Notification publication failed");
        vi.mocked(dependencies.socketNotificationsPublisher.publish).mockRejectedValueOnce(failure);
        await expect(facade.create({ gift: GIFT })).rejects.toBe(failure);
    });

    it("does not publish when persistence fails", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Gift write failed");
        vi.mocked(dependencies.giftsService.create).mockRejectedValueOnce(failure);
        await expect(facade.create({ gift: GIFT })).rejects.toBe(failure);
        expect(dependencies.dataVersionsFacade.getChanged).not.toHaveBeenCalled();
        expect(dependencies.socketNotificationsPublisher.publish).not.toHaveBeenCalled();
    });
});
