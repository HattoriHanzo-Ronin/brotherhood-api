import CvzEventsController from "../../src/controllers/cvz-events-controller.js";
import DefaultCvzEventsFacade from "../../src/facades/impl/default-cvz-events-facade.js";
import DefaultCvzEventsService from "../../src/services/impl/default-cvz-events-service.js";
import type { CvzEvent } from "../../src/types/cvz-events/cvz-events-model.js";
import createCvzEventsModel from "../fixtures/cvz-events-model.js";
import { once } from "node:events";
import { WebSocket } from "ws";
import type { SocketNotificationEvent } from "../../src/types/socket-sessions/socket-notifications-publisher.js";
import GiftsController from "../../src/controllers/gifts-controller.js";
import DefaultGiftsFacade from "../../src/facades/impl/default-gifts-facade.js";
import DefaultGiftsService from "../../src/services/impl/default-gifts-service.js";
import type { Gift } from "../../src/types/gifts/gifts-model.js";
import { SOCKET_DEFAULTS } from "../../src/config/constants.js";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseError } from "pg-protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TownCharactersController from "../../src/controllers/town-characters-controller.js";
import DefaultSocketSessionsService from "../../src/services/impl/default-socket-sessions-service.js";
import DefaultTownCharactersFacade from "../../src/facades/impl/default-town-characters-facade.js";
import DefaultTownCharactersMapper from "../../src/mappers/impl/default-town-characters-mapper.js";
import FileImageStorage from "../../src/utils/storage/impl/file-image-storage.js";
import { CHARACTER_IMAGE_MAX_BYTES } from "../../src/config/character-images.js";
import DefaultCharacterImagesService from "../../src/services/impl/default-character-images-service.js";
import DefaultCharacterGiftsService from "../../src/services/impl/default-character-gifts-service.js";
import DefaultUserCharacterInteractionsService from "../../src/services/impl/default-user-character-interactions-service.js";
import type { UserCharacterInteraction } from "../../src/types/user-character-interactions/user-character-interactions-model.js";
import DefaultTownCharactersService from "../../src/services/impl/default-town-characters-service.js";
import type { CharacterGift } from "../../src/types/character-gifts/character-gifts-model.js";
import type { TownCharacter } from "../../src/types/town-characters/town-characters-model.js";
import PostgresErrors from "../../src/utils/error/postgres/postgres-errors.js";
import { APP_ORIGIN, ADMIN_ID, CVZ_ID, PASSWORD, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

vi.mock("../../src/utils/logger/logger.js", () => ({
    default: { getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) }
}));

const EVENT: CvzEvent = { id: "9cc425f3-e016-4946-ad1f-d00f34a30650", name: "Festival", start_date: "2027-01-01", end_date: "2027-01-05" };
const FIRST_ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";
const SECOND_ID = "ba3afc64-2475-4547-bf02-0877afb20834";
const GIFT_ID = "29ad105b-a382-4bbb-ac3e-860f78474042";
const TODAY = "2026-12-11";
const YESTERDAY = "2026-12-10";
const TOMORROW = "2026-12-12";
const CHARACTERS: TownCharacter[] = [{ id: FIRST_ID, name: "Ada", event_id: null, event: null }, { id: SECOND_ID, name: "Bram", event_id: null, event: null }];
const GIFT = { id: GIFT_ID, name: "Apple", friendship_points: 5, gems: 0, gold: null };
const SHARED_GIFT: Gift = { id: GIFT_ID, name: GIFT.name, gems: GIFT.gems, gold: GIFT.gold };
const PNG_IMAGE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC", "base64");
const JPEG_IMAGE = Buffer.from("/9j/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAALCAABAAEBAREA/8QAJgABAAAAAAAAAAAAAAAAAAAAABABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAAPwA//9k=", "base64");
const WEBP_IMAGE = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
const LOSSLESS_WEBP_IMAGE = Buffer.from("UklGRhoAAABXRUJQVlA4TA4AAAAvAAAAAAfQ//73v/+BiA==", "base64");
const BREAD_ID = "6d2fd3af-7534-473f-94ae-1b69e6cb9460";
const BOWL_ID = "a0f4e93a-d139-49a4-9639-c28c43dc53d5";
const BREAD = { gift_id: BREAD_ID, friendship_points: 10 };
const BREAD_RESPONSE = { id: BREAD_ID, name: "Bread", friendship_points: 10, gems: 2, gold: null };

const INTERACTIONS: (UserCharacterInteraction & { userId: string })[] = [
    { userId: CVZ_ID, character_id: FIRST_ID, last_gift_date: YESTERDAY, last_talk_date: null },
    { userId: ADMIN_ID, character_id: SECOND_ID, last_gift_date: null, last_talk_date: TODAY }
];

type CharacterTransaction = {
    events: Map<string, CvzEvent>;
    characters: Map<string, TownCharacter>;
    interactions: (UserCharacterInteraction & { userId: string })[];
    gifts: Map<string, Gift>;
    characterGifts: Map<string, CharacterGift>;
    notifications: SocketNotificationEvent[];
    giftVersion: bigint;
    giftsChanged: boolean;
};

describe("Town characters and gifts HTTP", () => {
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;
    let deliveredEvents: SocketNotificationEvent[];
    let rejectGiftWrites: boolean;
    let imageDirectory: string;
    let afterCharactersRead: (() => Promise<void>) | undefined;

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response)[0];
    }

    beforeEach(async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(`${TODAY}T23:59:59Z`));
        imageDirectory = await mkdtemp(join(tmpdir(), "brotherhood-api-character-images-"));
        rejectGiftWrites = false;
        deliveredEvents = [];
        afterCharactersRead = undefined;
        let events = new Map([[EVENT.id, EVENT]]);
        let characters = new Map(CHARACTERS.map((character) => [character.id, character]));
        let gifts = new Map<string, Gift>([
            [GIFT_ID, SHARED_GIFT],
            [BREAD_ID, { id: BREAD_ID, name: "Bread", gems: 2, gold: null }],
            [BOWL_ID, { id: BOWL_ID, name: "Bowl", gems: null, gold: null }]
        ]);
        let characterGifts = new Map<string, CharacterGift>([[`${FIRST_ID}:${GIFT_ID}`, {
            character_id: FIRST_ID, gift_id: GIFT_ID, friendship_points: GIFT.friendship_points
        }]]);
        const socketSessionsService = new DefaultSocketSessionsService({ ...SOCKET_DEFAULTS, reservedConnections: new Map() });
        let interactions = [...INTERACTIONS];
        let giftVersion = 1n;
        let pendingTransaction = Promise.resolve();
        function tx<Result>(callback: (clientTx: CharacterTransaction) => Result | Promise<Result>): Promise<Result> {
            const transaction = pendingTransaction.then(async () => {
                const clientTx: CharacterTransaction = {
                    events: new Map(events), characters: new Map(characters), gifts: new Map(gifts), characterGifts: new Map(characterGifts), notifications: [],
                    giftVersion, giftsChanged: false, interactions: [...interactions]
                };
                const result = await callback(clientTx);
                events = clientTx.events;
                characters = clientTx.characters;
                gifts = clientTx.gifts;
                characterGifts = clientTx.characterGifts;
                giftVersion = clientTx.giftVersion;
                interactions = clientTx.interactions;
                for (const event of clientTx.notifications) {
                    deliveredEvents.push(event);
                    app.dispatchNotification(event);
                }

                return result;
            });
            pendingTransaction = transaction.then(() => undefined, () => undefined);
            return transaction;
        }

        const giftsService = new DefaultGiftsService<CharacterTransaction>({
            giftsModel: {
                async getAll({ clientTx }) {
                    return [...clientTx.gifts.values()].sort((first, second) => first.name.localeCompare(second.name));
                },
                async getByIds({ clientTx, giftIds }) {
                    return [...clientTx.gifts.values()].filter(({ id }) => giftIds.includes(id));
                },
                async insert({ clientTx, gift }) {
                    if ([...clientTx.gifts.values()].some(({ name }) => name === gift.name)) {
                        throw Object.assign(new DatabaseError("Duplicate gift", 0, "error"), { code: "23505", constraint: "gifts_name_key" });
                    }

                    const saved = { id: randomUUID(), ...gift };
                    clientTx.gifts.set(saved.id, saved);
                    clientTx.giftVersion++;
                    clientTx.giftsChanged = true;
                    return saved;
                },
                async update({ clientTx, id, data }) {
                    const gift = clientTx.gifts.get(id.toLowerCase());
                    if (!gift) {
                        return null;
                    }

                    if ([...clientTx.gifts.values()].some((candidate) => candidate.id !== gift.id && candidate.name === data.name)) {
                        throw Object.assign(new DatabaseError("Duplicate gift", 0, "error"), { code: "23505", constraint: "gifts_name_key" });
                    }

                    const updated = { ...gift, ...data };
                    clientTx.gifts.set(gift.id, updated);
                    clientTx.giftVersion++;
                    clientTx.giftsChanged = true;
                    return updated;
                },
                async delete({ clientTx, id }) {
                    if (!clientTx.gifts.delete(id.toLowerCase())) {
                        return null;
                    }

                    for (const [key, { gift_id }] of clientTx.characterGifts) {
                        if (gift_id === id.toLowerCase()) {
                            clientTx.characterGifts.delete(key);
                        }
                    }

                    clientTx.giftVersion++;
                    clientTx.giftsChanged = true;
                    return { id: id.toLowerCase() };
                }
            },
            entityError: PostgresErrors.gifts
        });
        const townCharactersFacade = new DefaultTownCharactersFacade<CharacterTransaction>({
            townCharactersService: new DefaultTownCharactersService<CharacterTransaction>({
                townCharactersModel: {
                    getAll: async (params) => {
                        const snapshot = params?.clientTx ?? { characters, events };
                        const result = [...snapshot.characters.values()].map((character) => {
                            return { ...character, event: character.event_id ? snapshot.events.get(character.event_id) ?? null : null };
                        });
                        await afterCharactersRead?.();
                        return result;
                    },
                    getById: async ({ clientTx: { characters }, id }) => characters.get(id.toLowerCase()) ?? null,
                    async insert({ clientTx: { characters, events }, character }) {
                        if ([...characters.values()].some(({ name }) => name === character.name)) {
                            throw Object.assign(new DatabaseError("Duplicate name", 0, "error"), {
                                code: "23505", constraint: "town_characters_name_key"
                            });
                        }

                        if (character.event_id && !events.has(character.event_id)) {
                            throw Object.assign(new DatabaseError("Unknown event", 0, "error"), { code: "23503", constraint: "town_characters_event_id_fkey" });
                        }

                        const created = { id: randomUUID(), ...character, event_id: character.event_id ?? null, event: character.event_id ? events.get(character.event_id) ?? null : null };
                        characters.set(created.id, created);
                        return created;
                    },
                    async update({ clientTx: { characters, events }, id, data: { name, event_id } }) {
                        const current = characters.get(id);
                        if (!current) {
                            return null;
                        }

                        const updated = { ...current, name: name ?? current.name, event_id: event_id === undefined ? current.event_id : event_id };
                        if (updated.event_id && !events.has(updated.event_id)) {
                            throw Object.assign(new DatabaseError("Unknown event", 0, "error"), { code: "23503", constraint: "town_characters_event_id_fkey" });
                        }

                        updated.event = updated.event_id ? events.get(updated.event_id) ?? null : null;
                        characters.set(id, updated);
                        return updated;
                    },
                    async delete({ clientTx, id }) {
                        if (!clientTx.characters.delete(id)) {
                            return null;
                        }

                        for (const [key, { character_id }] of clientTx.characterGifts) {
                            if (character_id === id) {
                                clientTx.characterGifts.delete(key);
                            }
                        }

                        clientTx.interactions = clientTx.interactions.filter(({ character_id }) => character_id !== id);
                        return { id };
                    }
                },
                entityError: PostgresErrors.townCharacters
            }),
            characterImagesService: new DefaultCharacterImagesService({
                imageConversionService: { convert: vi.fn(async () => WEBP_IMAGE) },
                imageStorage: new FileImageStorage({ imageDirectory, maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
                notFoundError: { apiError: "TOWN_CHARACTER_IMAGE_NOT_FOUND", message: "El personaje no tiene imagen" }
            }),
            giftsService,
            characterGiftsService: new DefaultCharacterGiftsService<CharacterTransaction>({
                characterGiftsModel: {
                    async insert({ clientTx, characterGift }) {
                        if (rejectGiftWrites) {
                            throw new Error("Gift write failed");
                        }

                        const key = `${characterGift.character_id}:${characterGift.gift_id}`;
                        if (clientTx.characterGifts.has(key)) {
                            return null;
                        }

                        clientTx.characterGifts.set(key, characterGift);
                        return characterGift;
                    },
                    async updatePoints({ clientTx, characterId, giftId, friendship_points }) {
                        const key = `${characterId.toLowerCase()}:${giftId.toLowerCase()}`;
                        const relation = clientTx.characterGifts.get(key);
                        if (!relation) {
                            return null;
                        }

                        const updated = { ...relation, friendship_points };
                        clientTx.characterGifts.set(key, updated);
                        return updated;
                    },
                    async getByCharacters({ clientTx, characterIds }) {
                        return [...(clientTx?.characterGifts ?? characterGifts).values()]
                            .filter(({ character_id }) => characterIds.includes(character_id));
                    },
                    async upsertMany({ clientTx, gifts }) {
                        if (rejectGiftWrites) {
                            throw new Error("Gift write failed");
                        }

                        for (const gift of gifts) {
                            clientTx.characterGifts.set(`${gift.character_id}:${gift.gift_id}`, gift);
                        }

                        return gifts;
                    },
                    async deleteMissing({ clientTx, characterId, giftIds }) {
                        for (const [key, { character_id, gift_id }] of clientTx.characterGifts) {
                            if (character_id === characterId && !giftIds.includes(gift_id)) {
                                clientTx.characterGifts.delete(key);
                            }
                        }
                    }
                }
            }),
            userCharacterInteractionsService: new DefaultUserCharacterInteractionsService({
                userCharacterInteractionsModel: {
                    async getByCharacters({ userId, characterIds, clientTx }) {
                        return clientTx.interactions
                            .filter((record) => record.userId === userId && characterIds.includes(record.character_id))
                            .map(({ character_id, last_gift_date, last_talk_date }) => ({ character_id, last_gift_date, last_talk_date }));
                    },
                    async upsert({ clientTx, userId, characterId, data }) {
                        const character_id = characterId.toLowerCase();
                        if (!clientTx.characters.has(character_id)) {
                            throw Object.assign(new DatabaseError("Unknown character", 0, "error"), {
                                code: "23503", constraint: "user_character_interactions_character_id_fkey"
                            });
                        }

                        const current = clientTx.interactions.find((record) => record.userId === userId && record.character_id === character_id);
                        const updated = {
                            character_id,
                            last_gift_date: data.last_gift_date ?? current?.last_gift_date ?? null,
                            last_talk_date: data.last_talk_date ?? current?.last_talk_date ?? null
                        };
                        clientTx.interactions = clientTx.interactions.filter((record) => record !== current);
                        clientTx.interactions.push({ userId, ...updated });
                        return updated;
                    }
                },
                entityError: PostgresErrors.userCharacterInteractions
            }),
            townCharactersMapper: DefaultTownCharactersMapper,
            readSnapshot: (callback) => callback({ events, characters, gifts, characterGifts, notifications: [], giftVersion, giftsChanged: false, interactions }),
            tx
        });
        app = await createAuthTestApp(socketSessionsService, undefined, undefined,
            new TownCharactersController({ townCharactersFacade }),
            new GiftsController({ giftsFacade: new DefaultGiftsFacade({
                giftsService, tx,
                readSnapshot: (callback) => callback({ events, characters, gifts, characterGifts, notifications: [], giftVersion, giftsChanged: false, interactions }),
                dataVersionsFacade: {
                    async getById({ clientTx }) { return { version: clientTx.giftVersion.toString() }; },
                    async getChanged({ clientTx }) { return clientTx.giftsChanged ? { gifts: clientTx.giftVersion.toString() } : {}; }
                },
                socketNotificationsPublisher: { async publish({ clientTx, event }) { clientTx.notifications.push(event); } }
            }) }), undefined, undefined, new CvzEventsController({ cvzEventsFacade: new DefaultCvzEventsFacade({
                cvzEventsService: new DefaultCvzEventsService({ cvzEventsModel: createCvzEventsModel<CharacterTransaction>() }),
                readSnapshot: (callback) => callback({ events, characters, gifts, characterGifts, notifications: [], giftVersion, giftsChanged: false, interactions }),
                tx
            }) }));
    });

    afterEach(async () => {
        await app.close();
        await rm(imageDirectory, { recursive: true, force: true });
        vi.useRealTimers();
    });

    it("associates events without changing names, gifts or interactions and exposes metadata to CVZ readers", async () => {
        const manager = await login("manager");
        const cvz = await login("cvz");
        const createdResponse = await app.request("/town-characters", {
            method: "POST", ...json({ name: "Seasonal", gifts: [BREAD], event_id: EVENT.id }, manager)
        });
        expect(createdResponse.status).toBe(201);
        const created = await createdResponse.json();
        expect(created).toEqual({ id: expect.any(String), name: "Seasonal", event_id: EVENT.id, event: EVENT, gifts: [BREAD_RESPONSE] });
        const path = `/town-characters/${FIRST_ID}`;
        const attached = await app.request(path, { method: "PATCH", ...json({ event_id: EVENT.id.toUpperCase() }, manager) });
        expect(await attached.json()).toEqual({ ...CHARACTERS[0], event_id: EVENT.id, event: EVENT, gifts: [GIFT] });
        const preserved = await app.request(path, { method: "PUT", ...json({ name: "Ada II" }, manager) });
        expect(await preserved.json()).toEqual({ ...CHARACTERS[0], name: "Ada II", event_id: EVENT.id, event: EVENT, gifts: [GIFT] });
        const changedEvent = await app.request(`/cvz-events/${EVENT.id}`, { method: "PATCH", ...json({ name: "Winter" }, manager) });
        expect(changedEvent.status).toBe(200);
        expect((await app.request("/cvz-events", json(undefined, cvz))).status).toBe(403);
        const listed = await (await app.request("/town-characters", json(undefined, cvz))).json();
        expect(listed.find(({ id }: TownCharacter) => id === FIRST_ID)).toEqual({
            ...CHARACTERS[0], name: "Ada II", event_id: EVENT.id, event: { ...EVENT, name: "Winter" }, gifts: [GIFT],
            interaction: { last_gift_date: YESTERDAY, last_talk_date: null }
        });
        const removed = await app.request(path, { method: "PUT", ...json({ event_id: null }, manager) });
        expect(await removed.json()).toEqual({ ...CHARACTERS[0], name: "Ada II", gifts: [GIFT] });
        for (const method of ["POST", "PATCH"]) {
            const response = await app.request(method === "POST" ? "/town-characters" : path, {
                method, ...json({ name: "Missing event", gifts: [], event_id: randomUUID() }, manager)
            });
            expect(response.status).toBe(404);
            expect(await response.json()).toMatchObject({ code: "EVENT_NOT_FOUND" });
        }

        expect((await (await app.request("/town-characters", json(undefined, cvz))).json()).find(({ id }: TownCharacter) => id === FIRST_ID)).toMatchObject({ name: "Ada II", event_id: null, gifts: [GIFT] });
        expect(deliveredEvents).toEqual([]);
    });

    it("lists characters with gifts and only the authenticated CVZ user's interaction dates", async () => {
        const access = await login("cvz");
        const response = await app.request(`/town-characters?userId=${ADMIN_ID}`, { headers: { Cookie: access } });

        expect(response.status).toBe(200);
        expect(response.headers.get("Data-Version")).toBeNull();
        expect(await response.json()).toEqual([
            { ...CHARACTERS[0], gifts: [GIFT], interaction: { last_gift_date: YESTERDAY, last_talk_date: null } },
            { ...CHARACTERS[1], gifts: [], interaction: null }
        ]);
    });

    it("reads the catalog and gifts from the same snapshot during a concurrent update", async () => {
        const access = await login("manager");
        afterCharactersRead = async () => {
            const response = await app.request(`/town-characters/${FIRST_ID}`, {
                method: "PATCH", ...json({ name: "Cora", gifts: [BREAD] }, access)
            });
            expect(response.status).toBe(200);
            const interaction = await app.request(`/town-characters/${FIRST_ID}/interactions`, {
                method: "PATCH", ...json({ last_gift_date: TODAY }, access)
            });
            expect(interaction.status).toBe(200);
        };

        const previous = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(previous.status).toBe(200);
        expect(previous.headers.get("Data-Version")).toBeNull();
        expect((await previous.json())[0]).toMatchObject({ name: "Ada", gifts: [GIFT], interaction: null });

        afterCharactersRead = undefined;
        const current = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(current.headers.get("Data-Version")).toBeNull();
        expect((await current.json())[0]).toMatchObject({ name: "Cora", gifts: [BREAD_RESPONSE], interaction: { last_gift_date: TODAY, last_talk_date: null } });
    });

    it("requires a valid session with the CVZ role for the character listing", async () => {
        for (const Cookie of ["", "access_token=invalid"]) {
            const response = await app.request("/town-characters", { headers: { Cookie } });
            expect(response.status).toBe(401);
        }

        const admin = await login("admin");
        const response = await app.request("/town-characters", { headers: { Cookie: admin } });
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
    });

    it.each(["PUT", "PATCH"])("requires a CVZ session and trusted origin for interaction writes via %s", async (method) => {
        const path = `/town-characters/${FIRST_ID}/interactions`;
        expect((await app.request(path, { method, ...json({ last_gift_date: TODAY }) })).status).toBe(401);
        const admin = await login("admin");
        expect((await app.request(path, { method, ...json({ last_gift_date: TODAY }, admin) })).status).toBe(403);
        const access = await login("cvz");
        const rejected = await app.request(path, {
            method, headers: { Cookie: access, Origin: "https://untrusted.example", "Content-Type": "application/json" },
            body: JSON.stringify({ last_gift_date: TODAY })
        });
        expect(rejected.status).toBe(403);
        expect(await rejected.json()).toMatchObject({ code: "ORIGIN_NOT_ALLOWED" });
    });

    it("updates only the current user's interaction dates with PATCH and PUT", async () => {
        const access = await login("cvz");
        const path = `/town-characters/${SECOND_ID}/interactions`;
        const first = await app.request(path, { method: "PATCH", ...json({ last_gift_date: TODAY }, access) });
        expect(first.status).toBe(200);
        expect(await first.json()).toEqual({ character_id: SECOND_ID, last_gift_date: TODAY, last_talk_date: null });

        vi.setSystemTime(new Date(`${TOMORROW}T00:00:01Z`));
        const stale = await app.request(path, { method: "PUT", ...json({ last_talk_date: TODAY }, access) });
        expect(stale.status).toBe(400);
        expect(await stale.json()).toMatchObject({ details: [{ field: "last_talk_date" }] });

        const second = await app.request(path, { method: "PUT", ...json({ last_talk_date: TOMORROW }, access) });
        expect(second.status).toBe(200);
        expect(await second.json()).toEqual({ character_id: SECOND_ID, last_gift_date: TODAY, last_talk_date: TOMORROW });
        expect(deliveredEvents).toEqual([]);
    });

    it("keeps two CVZ users' dates separate for the same character", async () => {
        const cvz = await login("cvz");
        const manager = await login("manager");
        const path = `/town-characters/${FIRST_ID}/interactions?userId=${CVZ_ID}`;
        const response = await app.request(path, { method: "PATCH", ...json({ last_talk_date: TODAY }, manager) });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ character_id: FIRST_ID, last_gift_date: null, last_talk_date: TODAY });
        const managerList = await app.request("/town-characters", { headers: { Cookie: manager } });
        expect((await managerList.json())[0].interaction).toEqual({ last_gift_date: null, last_talk_date: TODAY });
        const cvzList = await app.request("/town-characters", { headers: { Cookie: cvz } });
        expect((await cvzList.json())[0].interaction).toEqual({ last_gift_date: YESTERDAY, last_talk_date: null });
    });

    it("rejects empty updates, other users and invalid dates, and reports a missing character", async () => {
        const access = await login("cvz");
        const path = `/town-characters/${FIRST_ID}/interactions`;
        for (const body of [
            {}, { user_id: ADMIN_ID, last_gift_date: TODAY }, { last_talk_date: "2026-12-11T00:00:00Z" },
            { last_gift_date: YESTERDAY }, { last_talk_date: TOMORROW },
            { last_gift_date: null }, { last_gift_date: "2026-02-30" }
        ]) {
            const response = await app.request(path, { method: "PATCH", ...json(body, access) });
            expect(response.status).toBe(400);
        }

        const missing = await app.request(`/town-characters/${GIFT_ID}/interactions`, {
            method: "PATCH", ...json({ last_gift_date: TODAY }, access)
        });
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "TOWN_CHARACTER_NOT_FOUND" });
    });

    it.each(["manager"])("allows %s to create, update and delete town characters", async (username) => {
        const access = await login(username);
        const duplicate = await app.request("/town-characters", { method: "POST", ...json({ name: "Ada", gifts: [] }, access) });
        expect(duplicate.status).toBe(409);
        expect(await duplicate.json()).toMatchObject({ code: "TOWN_CHARACTER_NAME_ALREADY_EXISTS" });

        const createdResponse = await app.request("/town-characters", { method: "POST", ...json({ name: " Cora ", gifts: [BREAD] }, access) });
        expect(createdResponse.status).toBe(201);
        const { id, name, gifts } = await createdResponse.json();
        expect(name).toBe("Cora");
        expect(gifts).toEqual([BREAD_RESPONSE]);

        const path = `/town-characters/${id}`;
        for (const [method, nextName] of [["PATCH", "Dara"], ["PUT", "Elia"]]) {
            const response = await app.request(path, { method, ...json({ name: nextName }, access) });
            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ id, name: nextName, event_id: null, event: null, gifts });
        }

        const changedGift = { ...BREAD, friendship_points: 20 };
        const bowl = { gift_id: BOWL_ID, friendship_points: 3 };
        const updated = await app.request(path, { method: "PATCH", ...json({ gifts: [changedGift, bowl] }, access) });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toEqual({
            id,
            name: "Elia",
            event_id: null,
            event: null,
            gifts: [
                { ...BREAD_RESPONSE, friendship_points: changedGift.friendship_points },
                { id: BOWL_ID, name: "Bowl", friendship_points: 3, gems: null, gold: null }
            ]
        });
        const cleared = await app.request(path, { method: "PUT", ...json({ gifts: [] }, access) });
        expect(cleared.status).toBe(200);
        expect(await cleared.json()).toEqual({ id, name: "Elia", event_id: null, event: null, gifts: [] });

        const deleted = await app.request(path, { method: "DELETE", headers: { Cookie: access } });
        expect(deleted.status).toBe(200);
        expect(await deleted.json()).toEqual({ id });
        expect((await app.request(path, { method: "DELETE", headers: { Cookie: access } })).status).toBe(404);
    });

    it("shares gift identity and costs while keeping friendship points per character", async () => {
        const access = await login("manager");
        const updated = await app.request(`/town-characters/${SECOND_ID}`, {
            method: "PATCH", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 60 }] }, access)
        });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toMatchObject({ gifts: [{ ...GIFT, friendship_points: 60 }] });

        expect((await app.request(`/gifts/${GIFT_ID}`, { method: "PATCH", ...json({ gems: 3, gold: 10 }, access) })).status).toBe(200);
        const changed = await app.request(`/town-characters/${FIRST_ID}`, {
            method: "PUT", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 30 }] }, access)
        });
        expect(changed.status).toBe(200);
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(await listed.json()).toEqual([
            { ...CHARACTERS[0], gifts: [{ ...GIFT, gems: 3, gold: 10, friendship_points: 30 }], interaction: null },
            { ...CHARACTERS[1], gifts: [{ ...GIFT, gems: 3, gold: 10, friendship_points: 60 }], interaction: null }
        ]);

        expect((await app.request(`/town-characters/${FIRST_ID}`, { method: "PUT", ...json({ gifts: [] }, access) })).status).toBe(200);
        const remaining = await app.request("/town-characters", { headers: { Cookie: access } });
        expect((await remaining.json())[1].gifts).toEqual([{ ...GIFT, gems: 3, gold: 10, friendship_points: 60 }]);
        expect((await app.request(`/town-characters/${FIRST_ID}`, { method: "DELETE", headers: { Cookie: access } })).status).toBe(200);
        const afterDelete = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(await afterDelete.json()).toEqual([
            { ...CHARACTERS[1], gifts: [{ ...GIFT, gems: 3, gold: 10, friendship_points: 60 }], interaction: null }
        ]);
    });

    it("preserves shared costs and existing points when a relation write fails", async () => {
        const access = await login("manager");
        rejectGiftWrites = true;
        const response = await app.request(`/town-characters/${FIRST_ID}`, {
            method: "PATCH", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 90 }] }, access)
        });
        expect(response.status).toBe(500);
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect((await listed.json())[0]).toEqual({ ...CHARACTERS[0], gifts: [GIFT], interaction: null });
    });

    it.each(["admin", "cvz", "scoped"])("requires both roles for all management routes: %s", async (username) => {
        const access = await login(username);
        const requests = [
            { method: "GET", path: "/gifts" },
            { method: "POST", path: "/gifts" },
            { method: "PATCH", path: `/gifts/${GIFT_ID}` },
            { method: "PUT", path: `/gifts/${GIFT_ID}` },
            { method: "DELETE", path: `/gifts/${GIFT_ID}` },
            { method: "POST", path: "/town-characters" },
            { method: "POST", path: `/town-characters/${FIRST_ID}/gifts` },
            { method: "PATCH", path: `/town-characters/${FIRST_ID}` },
            { method: "PUT", path: `/town-characters/${FIRST_ID}` },
            { method: "DELETE", path: `/town-characters/${FIRST_ID}` },
            { method: "PATCH", path: `/town-characters/${FIRST_ID}/image` },
            { method: "PUT", path: `/town-characters/${FIRST_ID}/image` },
            { method: "PATCH", path: `/town-characters/${FIRST_ID}/gifts/${GIFT_ID}` },
            { method: "PUT", path: `/town-characters/${FIRST_ID}/gifts/${GIFT_ID}` }
        ];
        for (const { method, path } of requests) {
            const response = await app.request(path, { method, headers: { Cookie: access } });
            expect(response.status, `${method} ${path}`).toBe(403);
        }
    });

    it("requires authentication and the trusted origin for gift management", async () => {
        for (const { method, path } of [
            { method: "GET", path: "/gifts" }, { method: "POST", path: "/gifts" },
            { method: "PUT", path: `/gifts/${GIFT_ID}` }, { method: "PATCH", path: `/gifts/${GIFT_ID}` },
            { method: "DELETE", path: `/gifts/${GIFT_ID}` }
        ]) {
            expect((await app.request(path, { method })).status).toBe(401);
        }

        const access = await login("manager");
        const response = await app.request("/gifts", {
            method: "POST", ...json({ name: "Unexpected" }, access),
            headers: { Cookie: access, "Content-Type": "application/json", Origin: "https://foreign.example" }
        });
        expect(response.status).toBe(403);
    });

    it("creates, lists, renames and deletes shared gifts through their own endpoints", async () => {
        const access = await login("manager");
        const headers = { Cookie: access };
        expect((await app.request("/gifts")).status).toBe(401);
        const response = await app.request("/gifts", { method: "POST", ...json({ name: " Cherry ", gold: 4 }, access) });
        expect(response.status).toBe(201);
        const gift = await response.json();
        expect(gift).toEqual({ id: expect.any(String), name: "Cherry", gems: null, gold: 4 });
        const list = await app.request("/gifts", { headers });
        expect(list.status).toBe(200);
        expect(await list.json()).toMatchObject({ version: "2", data: expect.arrayContaining([gift]) });
        expect((await app.request("/gifts", { method: "POST", ...json({ name: "Cherry" }, access) })).status).toBe(409);
        const updated = await app.request(`/gifts/${gift.id}`, { method: "PUT", ...json({ name: "Cherry Basket" }, access) });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toEqual({ ...gift, name: "Cherry Basket" });
        const cleared = await app.request(`/gifts/${gift.id}`, { method: "PATCH", ...json({ gold: null }, access) });
        expect(await cleared.json()).toEqual({ ...gift, name: "Cherry Basket", gold: null });
        expect((await app.request(`/gifts/${gift.id}`, { method: "PATCH", ...json({ name: "Apple" }, access) })).status).toBe(409);
        expect((await app.request(`/gifts/${gift.id}`, { method: "DELETE", headers })).status).toBe(200);
        expect((await app.request(`/gifts/${gift.id}`, { method: "DELETE", headers })).status).toBe(404);
        expect((await app.request(`/gifts/${gift.id}`, { method: "PUT", ...json({ name: "Missing" }, access) })).status).toBe(404);
        expect((await app.request("/gifts/unknown/nested")).status).toBe(404);
    });

    it.each(["PATCH", "PUT"])("corrects only the requested relation points via %s", async (method) => {
        const access = await login("manager");
        expect((await app.request(`/town-characters/${FIRST_ID}`, {
            method: "PUT", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 5 }, BREAD] }, access)
        })).status).toBe(200);
        expect((await app.request(`/town-characters/${SECOND_ID}`, {
            method: "PUT", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 60 }] }, access)
        })).status).toBe(200);
        const response = await app.request(`/town-characters/${FIRST_ID}/gifts/${GIFT_ID.toUpperCase()}`, {
            method, ...json({ friendship_points: 30 }, access)
        });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ ...GIFT, friendship_points: 30 });
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(await listed.json()).toEqual([
            { ...CHARACTERS[0], gifts: [{ ...GIFT, friendship_points: 30 }, BREAD_RESPONSE], interaction: null },
            { ...CHARACTERS[1], gifts: [{ ...GIFT, friendship_points: 60 }], interaction: null }
        ]);
        const invalid = await app.request(`/town-characters/${FIRST_ID}/gifts/${GIFT_ID}`, {
            method, ...json({ friendship_points: 1.5 }, access)
        });
        expect(invalid.status).toBe(400);
        const unrelated = await app.request(`/town-characters/${FIRST_ID}/gifts/${BOWL_ID}`, {
            method, ...json({ friendship_points: 10 }, access)
        });
        expect(unrelated.status).toBe(404);
        expect(await unrelated.json()).toMatchObject({ code: "CHARACTER_GIFT_NOT_FOUND" });
    });

    it("deletes shared gifts and removes their character associations", async () => {
        const access = await login("manager");
        expect((await app.request(`/town-characters/${SECOND_ID}`, {
            method: "PUT", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 60 }] }, access)
        })).status).toBe(200);
        expect((await app.request(`/gifts/${GIFT_ID}`, { method: "DELETE", headers: { Cookie: access } })).status).toBe(200);
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(await listed.json()).toEqual(CHARACTERS.map((character) => ({ ...character, gifts: [], interaction: null })));
        const invalid = await app.request(`/town-characters/${FIRST_ID}`, {
            method: "PUT", ...json({ gifts: [{ gift_id: GIFT_ID, friendship_points: 5 }] }, access)
        });
        expect(invalid.status).toBe(404);
        expect(await invalid.json()).toMatchObject({ code: "GIFT_NOT_FOUND" });
    });

    it("reports an existing relation without changing its points", async () => {
        const access = await login("manager");
        const conflict = await app.request(`/town-characters/${FIRST_ID}/gifts`, {
            method: "POST", ...json({ gift_id: GIFT_ID, friendship_points: 60 }, access)
        });
        expect(conflict.status).toBe(409);
        expect(await conflict.json()).toMatchObject({ code: "CHARACTER_GIFT_ALREADY_EXISTS" });
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect((await listed.json())[0].gifts).toEqual([GIFT]);
        expect(deliveredEvents).toEqual([]);
    });

    it("allows one relation creation when two requests add the same gift", async () => {
        const access = await login("manager");
        const requests = [30, 60].map((friendship_points) => app.request(`/town-characters/${SECOND_ID}/gifts`, {
            method: "POST", ...json({ gift_id: GIFT_ID, friendship_points }, access)
        }));
        const results = await Promise.all(requests);
        expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
        const success = results.find(({ status }) => status === 201);
        const rejected = results.find(({ status }) => status === 409);
        if (!success || !rejected) {
            throw new Error("Missing relation creation result");
        }

        const created = await success.json();
        expect(await rejected.json()).toMatchObject({ code: "CHARACTER_GIFT_ALREADY_EXISTS" });
        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect((await listed.json())[1].gifts).toEqual([created]);
        expect(deliveredEvents).toEqual([]);
    });

    it("validates relation creation and reports missing characters and gifts", async () => {
        const access = await login("manager");
        const missing = "13abf296-15ab-47e1-a885-33400caa38e3";
        const unknownGift = await app.request(`/town-characters/${SECOND_ID}/gifts`, {
            method: "POST", ...json({ gift_id: missing, friendship_points: 10 }, access)
        });
        expect(unknownGift.status).toBe(404);
        expect(await unknownGift.json()).toMatchObject({ code: "GIFT_NOT_FOUND" });
        const unknownCharacter = await app.request(`/town-characters/${missing}/gifts`, {
            method: "POST", ...json({ gift_id: GIFT_ID, friendship_points: 10 }, access)
        });
        expect(unknownCharacter.status).toBe(404);
        expect(await unknownCharacter.json()).toMatchObject({ code: "TOWN_CHARACTER_NOT_FOUND" });
        const invalid = await app.request(`/town-characters/${SECOND_ID}/gifts`, {
            method: "POST", ...json({ gift_id: GIFT_ID, friendship_points: 1.5 }, access)
        });
        expect(invalid.status).toBe(400);
    });

    it.each(["admin", "cvz", "scoped"])("requires both roles for gift socket notices: %s", async (username) => {
        const access = await login(username);
        const session = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: access } });
        const { id } = await session.json();
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: access } });
        const closed = once(socket, "close");
        await once(socket, "open");
        const reply = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["gifts"] }));
        expect(JSON.parse((await reply)[0].toString())).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
        await closed;
    });

    it("notifies gift changes on existing socket sessions without notifying character changes", async () => {
        const access = await login("manager");
        const sockets: WebSocket[] = [];
        for (let index = 0; index < 2; index++) {
            const session = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: access } });
            const { id } = await session.json();
            const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: access } });
            await once(socket, "open");
            const acknowledged = once(socket, "message");
            socket.send(JSON.stringify({ entities: ["gifts"] }));
            expect(JSON.parse((await acknowledged)[0].toString())).toEqual({ subscribed: ["gifts"] });
            sockets.push(socket);
        }

        const createdNotices = sockets.map((socket) => once(socket, "message"));
        const createdResponse = await app.request("/gifts", { method: "POST", ...json({ name: "Cherry" }, access) });
        expect(createdResponse.status).toBe(201);
        const gift = await createdResponse.json();
        for (const [payload] of await Promise.all(createdNotices)) {
            expect(JSON.parse(payload.toString())).toEqual({ entity: "gifts", version: "2" });
        }

        const changed = once(sockets[0], "message");
        expect((await app.request(`/gifts/${gift.id}`, { method: "PATCH", ...json({ gems: 2 }, access) })).status).toBe(200);
        expect(JSON.parse((await changed)[0].toString())).toEqual({ entity: "gifts", version: "3" });
        const removed = once(sockets[0], "message");
        expect((await app.request(`/gifts/${gift.id}`, { method: "DELETE", headers: { Cookie: access } })).status).toBe(200);
        expect(JSON.parse((await removed)[0].toString())).toEqual({ entity: "gifts", version: "4" });
        expect(deliveredEvents).toHaveLength(3);

        expect((await app.request("/gifts", { method: "POST", ...json({ name: "Apple" }, access) })).status).toBe(409);
        expect((await app.request(`/town-characters/${FIRST_ID}`, { method: "PATCH", ...json({ name: "Updated" }, access) })).status).toBe(200);
        expect((await app.request(`/town-characters/${FIRST_ID}/gifts/${GIFT_ID}`, {
            method: "PATCH", ...json({ friendship_points: 30 }, access)
        })).status).toBe(200);
        expect(deliveredEvents).toHaveLength(3);
        const catalog = await app.request("/gifts", { headers: { Cookie: access } });
        expect(await catalog.json()).toMatchObject({ version: "4" });
    });

    it("validates the gift list before creating a character", async () => {
        const access = await login("manager");
        for (const body of [
            { name: "Cora" },
            { name: "Cora", gifts: [BREAD, { ...BREAD, gift_id: BREAD_ID.toUpperCase() }] },
            { name: "Cora", gifts: [{ ...BREAD, friendship_points: 1.5 }] }
        ]) {
            const response = await app.request("/town-characters", { method: "POST", ...json(body, access) });
            expect(response.status).toBe(400);
            expect(await response.json()).toMatchObject({ code: "VALIDATION_FAILED" });
        }
    });

    it("rolls back character creation and updates when saving gifts fails", async () => {
        const access = await login("manager");
        rejectGiftWrites = true;
        const created = await app.request("/town-characters", {
            method: "POST", ...json({ name: "Cora", gifts: [BREAD] }, access)
        });
        expect(created.status).toBe(500);
        const updated = await app.request(`/town-characters/${FIRST_ID}`, {
            method: "PATCH", ...json({ name: "Cora", gifts: [BREAD] }, access)
        });
        expect(updated.status).toBe(500);

        const listed = await app.request("/town-characters", { headers: { Cookie: access } });
        expect(await listed.json()).toEqual([
            { ...CHARACTERS[0], gifts: [GIFT], interaction: null },
            { ...CHARACTERS[1], gifts: [], interaction: null }
        ]);
    });

    it.each(["PUT", "PATCH"])("requires authentication to upload an image via %s", async (method) => {
        const response = await app.request(`/town-characters/${FIRST_ID}/image`, {
            method, headers: { "Content-Type": "image/webp" }, body: new Uint8Array(WEBP_IMAGE)
        });
        expect(response.status).toBe(401);
        expect(await readdir(imageDirectory)).toEqual([]);
    });

    it("stores, serves and replaces a character image under its canonical UUID", async () => {
        const path = `/town-characters/${FIRST_ID}/image`;
        const manager = await login("manager");
        const missing = await app.request(path);
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "TOWN_CHARACTER_IMAGE_NOT_FOUND" });

        const uploaded = await app.request(`/town-characters/${FIRST_ID.toUpperCase()}/image`, {
            method: "PUT",
            headers: { Cookie: manager, "Content-Type": "image/webp" },
            body: new Uint8Array(WEBP_IMAGE)
        });
        expect(uploaded.status).toBe(204);
        const firstImage = await app.request(path);
        expect(firstImage.headers.get("Content-Type")).toBe("image/webp");
        expect(firstImage.headers.get("X-Content-Type-Options")).toBe("nosniff");
        expect(Buffer.from(await firstImage.arrayBuffer())).toEqual(WEBP_IMAGE);

        const replaced = await app.request(path, {
            method: "PATCH",
            headers: { Cookie: manager, "Content-Type": "image/webp" },
            body: new Uint8Array(LOSSLESS_WEBP_IMAGE)
        });
        expect(replaced.status).toBe(204);
        const secondImage = await app.request(path);
        expect(secondImage.headers.get("Content-Type")).toBe("image/webp");
        expect(Buffer.from(await secondImage.arrayBuffer())).toEqual(LOSSLESS_WEBP_IMAGE);
        expect(await readdir(imageDirectory)).toEqual([FIRST_ID]);

        const deleted = await app.request(`/town-characters/${FIRST_ID}`, { method: "DELETE", headers: { Cookie: manager } });
        expect(deleted.status).toBe(200);
        expect(await readdir(imageDirectory)).toEqual([]);
        const afterDelete = await app.request(path, { headers: { Cookie: manager } });
        expect(await afterDelete.json()).toMatchObject({ code: "TOWN_CHARACTER_NOT_FOUND" });
    });

    it("accepts JPEG and PNG uploads and serves their converted WebP bytes", async () => {
        const access = await login("manager");
        for (const [contentType, bytes, method] of [["image/png", PNG_IMAGE, "PUT"], ["image/jpeg", JPEG_IMAGE, "PATCH"]] as const) {
            const path = `/town-characters/${FIRST_ID}/image`;
            const response = await app.request(path, { method, headers: { Cookie: access, "Content-Type": contentType }, body: new Uint8Array(bytes) });
            expect(response.status).toBe(204);
            const image = await app.request(path);
            expect(image.headers.get("Content-Type")).toBe("image/webp");
            expect(Buffer.from(await image.arrayBuffer())).toEqual(WEBP_IMAGE);
        }
    });

    it("rejects other formats, invalid bytes, excess size and images for unknown characters", async () => {
        const access = await login("manager");
        async function upload(id: string, mediaType: string, bytes: Buffer): Promise<Response> {
            return app.request(`/town-characters/${id}/image`, {
                method: "PUT",
                headers: { Cookie: access, "Content-Type": mediaType },
                body: new Uint8Array(bytes)
            });
        }

        for (const [type, bytes, status, code] of [
            ["image/gif", Buffer.from("GIF89a"), 415, "UNSUPPORTED_CHARACTER_IMAGE_TYPE"],
            ["image/jpeg", PNG_IMAGE, 400, "VALIDATION_FAILED"],
            ["image/png", JPEG_IMAGE, 400, "VALIDATION_FAILED"],
            ["image/webp", PNG_IMAGE, 400, "VALIDATION_FAILED"],
            ["image/webp", WEBP_IMAGE.subarray(0, -2), 400, "VALIDATION_FAILED"],
            ["image/webp", Buffer.alloc(5 * 1024 * 1024 + 1), 413, "PAYLOAD_TOO_LARGE"]
        ] as const) {
            const response = await upload(FIRST_ID, type, bytes);
            expect(response.status).toBe(status);
            expect(await response.json()).toMatchObject({ code });
        }

        const unknown = await upload("13abf296-15ab-47e1-a885-33400caa38e3", "image/webp", WEBP_IMAGE);
        expect(unknown.status).toBe(404);
        expect(await unknown.json()).toMatchObject({ code: "TOWN_CHARACTER_NOT_FOUND" });
        expect(await readdir(imageDirectory)).toEqual([]);

        for (const bytes of [PNG_IMAGE, JPEG_IMAGE]) {
            await writeFile(join(imageDirectory, FIRST_ID), bytes);
            const response = await app.request(`/town-characters/${FIRST_ID}/image`);
            expect(response.status).toBe(500);
            expect(await response.json()).toMatchObject({ code: "INTERNAL_ERROR" });
        }
    });
});
