import CvzEventsController from "../../src/controllers/cvz-events-controller.js";
import DefaultCvzEventsFacade from "../../src/facades/impl/default-cvz-events-facade.js";
import DefaultCvzEventsService from "../../src/services/impl/default-cvz-events-service.js";
import type { CvzEvent } from "../../src/types/cvz-events/cvz-events-model.js";
import createCvzEventsModel from "../fixtures/cvz-events-model.js";
import SquadCatSkinsController from "../../src/controllers/squad-cat-skins-controller.js";
import DefaultSquadCatSkinsFacade from "../../src/facades/impl/default-squad-cat-skins-facade.js";
import DefaultSquadCatSkinsService from "../../src/services/impl/default-squad-cat-skins-service.js";
import type { SquadCatSkin } from "../../src/types/squad-cat-skins/squad-cat-skins-model.js";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import FileImageStorage from "../../src/utils/storage/impl/file-image-storage.js";
import DefaultCharacterImagesService from "../../src/services/impl/default-character-images-service.js";
import { CHARACTER_IMAGE_MAX_BYTES } from "../../src/config/character-images.js";
import { randomUUID } from "node:crypto";
import { DatabaseError } from "pg-protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SquadCatsController from "../../src/controllers/squad-cats-controller.js";
import DefaultSquadCatsFacade from "../../src/facades/impl/default-squad-cats-facade.js";
import DefaultSquadCatsMapper from "../../src/mappers/impl/default-squad-cats-mapper.js";
import DefaultSquadCatsService from "../../src/services/impl/default-squad-cats-service.js";
import DefaultSquadCatSkillsService from "../../src/services/impl/default-squad-cat-skills-service.js";
import SquadCatSkillsSchema from "../../src/schemas/squad-cat-skills-schema.js";
import type { SquadCat } from "../../src/types/squad-cats/squad-cats-model.js";
import type { SquadCatSkill } from "../../src/types/squad-cat-skills/squad-cat-skills-model.js";
import PostgresErrors from "../../src/utils/error/postgres/postgres-errors.js";
import { PASSWORD, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

vi.mock("../../src/utils/logger/logger.js", () => {
    return { default: { getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) } };
});

const EVENT: CvzEvent = { id: "9cc425f3-e016-4946-ad1f-d00f34a30650", name: "Festival", start_date: "2027-01-01", end_date: "2027-01-05" };
const CAT_ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";
const WEBP_IMAGE = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
const REPLACEMENT_IMAGE = Buffer.from("UklGRhoAAABXRUJQVlA4TA4AAAAvAAAAAAfQ//73v/+BiA==", "base64");
const SKILL_ID = "29ad105b-a382-4bbb-ac3e-860f78474042";
const CAT: SquadCat = {
    id: CAT_ID, name: "Ember", event_id: null, event: null, rarity: "EPIC", attack: 120, attack_speed: 1.25, critical_chance: 12.5, attack_range: 3
};
const SKILL = { name: "Flame", cooldown: 3.25, damage_multiplier: 1.75, burn_percentage: 12.5, burn_duration: 4.25 };
const CAT_INPUT = {
    name: " Frost ", rarity: "rare", attack: 100, attack_speed: 0.75, critical_chance: 7.25, attack_range: 2, skills: [SKILL]
};

const SKIN_ID = "f5ddfbd3-49bf-4c28-9a7f-9f2fe9810e12";
const SKIN = { id: SKIN_ID, cat_id: CAT_ID, name: "Amber", attack_percentage: 12.5 };

type SquadTransaction = { events: Map<string, CvzEvent>; cats: Map<string, SquadCat>; skills: Map<string, SquadCatSkill>; skins: Map<string, SquadCatSkin> };

describe("Squad cats HTTP", () => {
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;
    let imageDirectory: string;
    let rejectSkillWrites: boolean;
    let afterCatsRead: (() => Promise<void>) | undefined;

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response)[0];
    }

    beforeEach(async () => {
        imageDirectory = await mkdtemp(join(tmpdir(), "brotherhood-api-squad-images-"));
        rejectSkillWrites = false;
        afterCatsRead = undefined;
        const [skill] = SquadCatSkillsSchema.getListSchema().parse([SKILL]);
        let state: SquadTransaction = {
            events: new Map([[EVENT.id, EVENT]]),
            cats: new Map([[CAT_ID, CAT]]),
            skins: new Map([[SKIN_ID, SKIN]]),
            skills: new Map([[SKILL_ID, { id: SKILL_ID, cat_id: CAT_ID, ...skill }]])
        };
        let pendingTransaction = Promise.resolve();
        function tx<Result>(callback: (clientTx: SquadTransaction) => Result | Promise<Result>): Promise<Result> {
            const transaction = pendingTransaction.then(async () => {
                const clientTx = { events: new Map(state.events), cats: new Map(state.cats), skills: new Map(state.skills), skins: new Map(state.skins) };
                const result = await callback(clientTx);
                state = clientTx;
                return result;
            });
            pendingTransaction = transaction.then(() => undefined, () => undefined);
            return transaction;
        }

        const squadCatsService = new DefaultSquadCatsService<SquadTransaction>({
            squadCatsModel: {
                async getAll({ clientTx }) {
                    const cats = [...clientTx.cats.values()].map((cat) => {
                        return { ...cat, event: cat.event_id ? clientTx.events.get(cat.event_id) ?? null : null };
                    }).sort((first, second) => first.name.localeCompare(second.name));
                    await afterCatsRead?.();
                    return cats;
                },
                async getById({ clientTx, id }) {
                    const cat = clientTx.cats.get(id.toLowerCase());
                    return cat ? { id: cat.id } : null;
                },
                async insert({ clientTx, cat }) {
                    if ([...clientTx.cats.values()].some(({ name }) => name === cat.name)) {
                        throw Object.assign(new DatabaseError("Duplicate name", 0, "error"), {
                            code: "23505", constraint: "squad_cats_name_key"
                        });
                    }

                    if (cat.event_id && !clientTx.events.has(cat.event_id)) {
                        throw Object.assign(new DatabaseError("Unknown event", 0, "error"), { code: "23503", constraint: "squad_cats_event_id_fkey" });
                    }

                    const created = { id: randomUUID(), ...cat, event_id: cat.event_id ?? null, event: cat.event_id ? clientTx.events.get(cat.event_id) ?? null : null };
                    clientTx.cats.set(created.id, created);
                    return created;
                },
                async update({ clientTx, id, data }) {
                    const current = clientTx.cats.get(id);
                    if (!current) {
                        return null;
                    }

                    if ([...clientTx.cats.values()].some((cat) => cat.id !== id && cat.name === data.name)) {
                        throw Object.assign(new DatabaseError("Duplicate name", 0, "error"), {
                            code: "23505", constraint: "squad_cats_name_key"
                        });
                    }

                    const updated = { ...current, ...data };
                    if (updated.event_id && !clientTx.events.has(updated.event_id)) {
                        throw Object.assign(new DatabaseError("Unknown event", 0, "error"), { code: "23503", constraint: "squad_cats_event_id_fkey" });
                    }

                    updated.event = updated.event_id ? clientTx.events.get(updated.event_id) ?? null : null;
                    clientTx.cats.set(id, updated);
                    return updated;
                },
                async delete({ clientTx, id }) {
                    if (!clientTx.cats.delete(id)) {
                        return null;
                    }

                    for (const skill of clientTx.skills.values()) {
                        if (skill.cat_id === id) {
                            clientTx.skills.delete(skill.id);
                        }
                    }

                    for (const skin of clientTx.skins.values()) {
                        if (skin.cat_id === id) {
                            clientTx.skins.delete(skin.id);
                        }
                    }

                    return { id };
                }
            },
            entityError: PostgresErrors.squadCats
        });
        const squadCatSkinImagesService = new DefaultCharacterImagesService({
            imageConversionService: { convert: vi.fn(async () => WEBP_IMAGE) },
            imageStorage: new FileImageStorage({ imageDirectory: join(imageDirectory, "skin-images"), maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
            notFoundError: { apiError: "SQUAD_CAT_SKIN_IMAGE_NOT_FOUND", message: "La skin no tiene imagen" }
        });
        const squadCatSkinsService = new DefaultSquadCatSkinsService<SquadTransaction>({
            squadCatSkinsModel: {
                async getAll({ clientTx }) {
                    return [...clientTx.skins.values()].sort((first, second) => first.name.localeCompare(second.name));
                },
                async getByCats({ clientTx, catIds }) {
                    return [...clientTx.skins.values()].filter(({ cat_id }) => catIds.includes(cat_id));
                },
                async getById({ clientTx, id }) {
                    return clientTx.skins.get(id.toLowerCase()) ?? null;
                },
                async insert({ clientTx, skin }) {
                    if (!clientTx.cats.has(skin.cat_id)) {
                        throw Object.assign(new DatabaseError("Unknown cat", 0, "error"), { code: "23503", constraint: "squad_cat_skins_cat_id_fkey" });
                    }

                    if ([...clientTx.skins.values()].some(({ cat_id, name }) => cat_id === skin.cat_id && name === skin.name)) {
                        throw Object.assign(new DatabaseError("Duplicate skin", 0, "error"), { code: "23505", constraint: "squad_cat_skins_cat_id_name_key" });
                    }

                    const saved = { id: randomUUID(), ...skin };
                    clientTx.skins.set(saved.id, saved);
                    return saved;
                },
                async update({ clientTx, id, data }) {
                    const skin = clientTx.skins.get(id.toLowerCase());
                    if (!skin) {
                        return null;
                    }

                    const updated = { ...skin, ...data };
                    if ([...clientTx.skins.values()].some((candidate) => candidate.id !== skin.id && candidate.cat_id === updated.cat_id && candidate.name === updated.name)) {
                        throw Object.assign(new DatabaseError("Duplicate skin", 0, "error"), { code: "23505", constraint: "squad_cat_skins_cat_id_name_key" });
                    }

                    clientTx.skins.set(skin.id, updated);
                    return updated;
                },
                async delete({ clientTx, id }) {
                    return clientTx.skins.delete(id.toLowerCase()) ? { id: id.toLowerCase() } : null;
                }
            },
            entityError: PostgresErrors.squadCatSkins
        });
        const squadCatSkinsFacade = new DefaultSquadCatSkinsFacade({
            squadCatsService, squadCatSkinsService, squadCatSkinImagesService,
            readSnapshot: (callback) => callback(state), tx
        });
        const squadCatsFacade = new DefaultSquadCatsFacade<SquadTransaction>({
            squadCatSkinsService, squadCatSkinImagesService,
            squadCatImagesService: new DefaultCharacterImagesService({
                imageConversionService: { convert: vi.fn(async () => WEBP_IMAGE) },
                imageStorage: new FileImageStorage({ imageDirectory, maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
                notFoundError: { apiError: "SQUAD_CAT_IMAGE_NOT_FOUND", message: "El gato de escuadrón no tiene imagen" }
            }),
            squadCatsService,
            squadCatSkillsService: new DefaultSquadCatSkillsService({
                squadCatSkillsModel: {
                    getByCats: async ({ clientTx, catIds }) => {
                        return [...clientTx.skills.values()].filter(({ cat_id }) => catIds.includes(cat_id));
                    },
                    async upsertMany({ clientTx, skills }) {
                        if (rejectSkillWrites) {
                            throw new Error("Skill write failed");
                        }

                        return skills.map((skill) => {
                            const previous = [...clientTx.skills.values()].find(({ cat_id, name }) => {
                                return cat_id === skill.cat_id && name === skill.name;
                            });
                            const saved = { id: previous?.id ?? randomUUID(), ...skill };
                            clientTx.skills.set(saved.id, saved);
                            return saved;
                        });
                    },
                    async deleteMissing({ clientTx, catId, names }) {
                        for (const skill of clientTx.skills.values()) {
                            if (skill.cat_id === catId && !names.includes(skill.name)) {
                                clientTx.skills.delete(skill.id);
                            }
                        }
                    }
                },
                entityError: PostgresErrors.squadCatSkills
            }),
            squadCatsMapper: DefaultSquadCatsMapper,
            readSnapshot: (callback) => callback(state),
            tx
        });
        app = await createAuthTestApp(undefined, undefined, undefined, undefined, undefined, new SquadCatsController({ squadCatsFacade }),
            new SquadCatSkinsController({ squadCatSkinsFacade }), new CvzEventsController({ cvzEventsFacade: new DefaultCvzEventsFacade({
                cvzEventsService: new DefaultCvzEventsService({ cvzEventsModel: createCvzEventsModel<SquadTransaction>() }),
                readSnapshot: (callback) => callback(state), tx
            }) }));
    });

    afterEach(async () => {
        await app.close();
        await rm(imageDirectory, { recursive: true, force: true });
    });

    it("assigns and clears events independently of skills and skins while exposing updated metadata to CVZ", async () => {
        const manager = await login("manager");
        const cvz = await login("cvz");
        const createdResponse = await app.request("/squad-cats", { method: "POST", ...json({ ...CAT_INPUT, event_id: EVENT.id }, manager) });
        expect(createdResponse.status).toBe(201);
        expect(await createdResponse.json()).toMatchObject({ name: "Frost", event_id: EVENT.id, event: EVENT, skills: [SKILL], skins: [] });
        const path = `/squad-cats/${CAT_ID}`;
        const initial = (await (await app.request("/squad-cats", json(undefined, cvz))).json())[0];
        const attached = await app.request(path, { method: "PUT", ...json({ event_id: EVENT.id.toUpperCase() }, manager) });
        expect(await attached.json()).toEqual({ ...initial, event_id: EVENT.id, event: EVENT });
        const preserved = await app.request(path, { method: "PATCH", ...json({ attack: 130 }, manager) });
        expect(await preserved.json()).toEqual({ ...initial, attack: 130, event_id: EVENT.id, event: EVENT });
        expect((await app.request(`/cvz-events/${EVENT.id}`, { method: "PUT", ...json({ name: "Winter" }, manager) })).status).toBe(200);
        expect((await app.request("/cvz-events", json(undefined, cvz))).status).toBe(403);
        const listed = await (await app.request("/squad-cats", json(undefined, cvz))).json();
        expect(listed.find(({ id }: SquadCat) => id === CAT_ID)).toEqual({ ...initial, attack: 130, event_id: EVENT.id, event: { ...EVENT, name: "Winter" } });
        const removed = await app.request(path, { method: "PATCH", ...json({ event_id: null }, manager) });
        expect(await removed.json()).toEqual({ ...initial, attack: 130 });
        for (const method of ["POST", "PATCH"]) {
            const response = await app.request(method === "POST" ? "/squad-cats" : path, {
                method, ...json(method === "POST" ? { ...CAT_INPUT, name: "Unknown", event_id: randomUUID() } : { event_id: randomUUID() }, manager)
            });
            expect(response.status).toBe(404);
            expect(await response.json()).toMatchObject({ code: "EVENT_NOT_FOUND" });
        }
    });

    it("lists cats with their skill effects and requires CVZ for reads", async () => {
        expect((await app.request("/squad-cats")).status).toBe(401);
        const admin = await login("admin");
        expect((await app.request("/squad-cats", { headers: { Cookie: admin } })).status).toBe(403);
        const cvz = await login("cvz");
        const response = await app.request("/squad-cats", { headers: { Cookie: cvz } });
        expect(response.status).toBe(200);
        expect(response.headers.get("Data-Version")).toBeNull();
        const [cat] = await response.json();
        expect(cat).toMatchObject({ ...CAT, skills: [{ id: SKILL_ID, ...SKILL }] });
        expect(cat.skills[0]).not.toHaveProperty("cat_id");
        expect(cat.skills[0]).not.toHaveProperty("stun_duration");
        expect(cat.skills[0]).not.toHaveProperty("wall_repair_duration");
        expect((await app.request("/squad-cats/unknown")).status).toBe(404);
        expect((await app.request("/squad-cats", { method: "POST" })).status).toBe(401);
    });

    it.each(["manager"])("allows %s to create, edit and delete cats together with their skills", async (username) => {
        const access = await login(username);
        const createdResponse = await app.request("/squad-cats", { method: "POST", ...json(CAT_INPUT, access) });
        expect(createdResponse.status).toBe(201);
        const created = await createdResponse.json();
        const { id } = created;
        expect(created).toMatchObject({ name: "Frost", rarity: "RARE", skills: [{ ...SKILL, id: expect.any(String) }] });

        const duplicate = await app.request("/squad-cats", { method: "POST", ...json(CAT_INPUT, access) });
        expect(duplicate.status).toBe(409);
        expect(await duplicate.json()).toMatchObject({ code: "SQUAD_CAT_NAME_ALREADY_EXISTS" });

        const path = `/squad-cats/${id}`;
        for (const method of ["PATCH", "PUT"]) {
            const response = await app.request(path, { method, ...json({ attack: 140 }, access) });
            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ ...created, attack: 140 });
        }

        const changed = await app.request(path, {
            method: "PATCH", ...json({ skills: [{ ...SKILL, cooldown: 2, stun_duration: 1.25, slow_percentage: 0 }, { name: "Heal", cooldown: 8, wall_repair_percentage: 5 }] }, access)
        });
        expect(changed.status).toBe(200);
        const { skills } = await changed.json();
        expect(skills).toEqual([
            expect.objectContaining({ id: created.skills[0].id, cooldown: 2, stun_duration: 1.25, slow_percentage: 0 }),
            expect.objectContaining({ name: "Heal", wall_repair_percentage: 5 })
        ]);

        expect(skills[1]).not.toHaveProperty("damage_multiplier");

        const cleared = await app.request(path, { method: "PUT", ...json({ skills: [] }, access) });
        expect(cleared.status).toBe(200);
        expect((await cleared.json()).skills).toEqual([]);
        const renamed = await app.request(path, { method: "PATCH", ...json({ name: "Ember" }, access) });
        expect(renamed.status).toBe(409);
        const deleted = await app.request(path, { method: "DELETE", headers: { Cookie: access } });
        expect(deleted.status).toBe(200);
        expect(await deleted.json()).toEqual({ id });
        expect((await app.request(path, { method: "DELETE", headers: { Cookie: access } })).status).toBe(404);
    });

    it("serves images publicly and requires ADMIN and CVZ together to replace them under the canonical UUID", async () => {
        const path = `/squad-cats/${CAT_ID}/image`;
        const missing = await app.request(path);
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "SQUAD_CAT_IMAGE_NOT_FOUND" });
        expect((await app.request(path, { method: "PUT" })).status).toBe(401);

        for (const [username, method, bytes] of [["manager", "PUT", WEBP_IMAGE], ["manager", "PATCH", REPLACEMENT_IMAGE]] as const) {
            const access = await login(username);
            const uploaded = await app.request(`/squad-cats/${CAT_ID.toUpperCase()}/image`, {
                method, headers: { Cookie: access, "Content-Type": "image/webp" }, body: new Uint8Array(bytes)
            });
            expect(uploaded.status).toBe(204);
            const image = await app.request(path);
            expect(image.status).toBe(200);
            expect(image.headers.get("Content-Type")).toBe("image/webp");
            expect(image.headers.get("Cache-Control")).toBe("no-store");
            expect(image.headers.get("X-Content-Type-Options")).toBe("nosniff");
            expect(Buffer.from(await image.arrayBuffer())).toEqual(bytes);
            expect(await readdir(imageDirectory)).toEqual([CAT_ID]);
        }

        const access = await login("manager");
        expect((await app.request(`/squad-cats/${CAT_ID}`, { method: "DELETE", headers: { Cookie: access } })).status).toBe(200);
        expect(await readdir(imageDirectory)).toEqual([]);
        const deleted = await app.request(path);
        expect(deleted.status).toBe(404);
        expect(await deleted.json()).toMatchObject({ code: "SQUAD_CAT_NOT_FOUND" });
    });

    it("converts PNG and JPEG uploads for cats and skins", async () => {
        const access = await login("manager");
        const created = await app.request("/squad-cat-skins", { method: "POST", ...json({ cat_id: CAT_ID, name: "Conversion skin", attack_percentage: 5 }, access) });
        expect(created.status).toBe(201);
        const { id } = await created.json();
        for (const path of [`/squad-cats/${CAT_ID}/image`, `/squad-cat-skins/${id}/image`]) {
            for (const [contentType, bytes, method] of [["image/png", Buffer.from("89504e470d0a1a0a", "hex"), "PUT"], ["image/jpeg", Buffer.from("ffd8ff", "hex"), "PATCH"]] as const) {
                const response = await app.request(path, { method, headers: { Cookie: access, "Content-Type": contentType }, body: new Uint8Array(bytes) });
                expect(response.status).toBe(204);
                const image = await app.request(path);
                expect(image.headers.get("Content-Type")).toBe("image/webp");
                expect(Buffer.from(await image.arrayBuffer())).toEqual(WEBP_IMAGE);
            }
        }
    });

    it("rejects invalid images and unknown cats without storing files", async () => {
        const access = await login("manager");
        for (const [id, contentType, bytes, status] of [
            [CAT_ID, "image/png", WEBP_IMAGE, 400],
            [CAT_ID, "image/jpeg", WEBP_IMAGE, 400],
            [CAT_ID, "image/webp", Buffer.from("invalid"), 400],
            [CAT_ID, "image/webp", Buffer.alloc(CHARACTER_IMAGE_MAX_BYTES + 1), 413],
            [SKILL_ID, "image/webp", WEBP_IMAGE, 404],
            ["invalid-id", "image/webp", WEBP_IMAGE, 400]
        ] as const) {
            const response = await app.request(`/squad-cats/${id}/image`, {
                method: "PUT", headers: { Cookie: access, "Content-Type": contentType }, body: new Uint8Array(bytes)
            });
            expect(response.status).toBe(status);
        }

        expect(await readdir(imageDirectory)).toEqual([]);
    });

    it("validates the full input, duplicate skill names and numeric precision before writing", async () => {
        const access = await login("manager");
        for (const data of [
            { ...CAT_INPUT, rarity: "UNKNOWN" },
            { ...CAT_INPUT, name: "x".repeat(101) },
            { ...CAT_INPUT, attack: 1.25 },
            { ...CAT_INPUT, attack_speed: 10000 },
            { ...CAT_INPUT, critical_chance: 1000 },
            { ...CAT_INPUT, skills: undefined },
            { ...CAT_INPUT, skills: [SKILL, { ...SKILL, name: " Flame " }] },
            { ...CAT_INPUT, skills: [{ ...SKILL, cooldown: 1.234 }] },
            { ...CAT_INPUT, skills: [{ ...SKILL, damage_multiplier: "2.5" }] },
            { ...CAT_INPUT, skills: [{ ...SKILL, enemy_damage_taken_bonus: 1000 }] },
            { ...CAT_INPUT, skills: [{ ...SKILL, name: "x".repeat(101) }] }
        ]) {
            const response = await app.request("/squad-cats", { method: "POST", ...json(data, access) });
            expect(response.status).toBe(400);
            expect(await response.json()).toMatchObject({ code: "VALIDATION_FAILED" });
        }

        const empty = await app.request(`/squad-cats/${CAT_ID}`, { method: "PATCH", ...json({}, access) });
        expect(empty.status).toBe(400);
        const invalidId = await app.request("/squad-cats/invalid", { method: "PUT", ...json({ attack: 1 }, access) });
        expect(invalidId.status).toBe(400);
        const missing = await app.request(`/squad-cats/${SKILL_ID}`, { method: "PUT", ...json({ skills: [] }, access) });
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "SQUAD_CAT_NOT_FOUND" });
    });

    it("rolls back both cat and skill edits when saving skills fails", async () => {
        const access = await login("manager");
        rejectSkillWrites = true;
        expect((await app.request("/squad-cats", { method: "POST", ...json(CAT_INPUT, access) })).status).toBe(500);
        const edit = await app.request(`/squad-cats/${CAT_ID}`, {
            method: "PATCH", ...json({ name: "Changed", skills: [{ name: "Replacement", cooldown: 1 }] }, access)
        });
        expect(edit.status).toBe(500);
        const listed = await app.request("/squad-cats", { headers: { Cookie: access } });
        expect(await listed.json()).toEqual([expect.objectContaining({ ...CAT, skills: [expect.objectContaining({ id: SKILL_ID, ...SKILL })] })]);
    });

    it("reads cat stats and skills from the same snapshot during a concurrent edit", async () => {
        const access = await login("manager");
        afterCatsRead = async () => {
            const edit = await app.request(`/squad-cats/${CAT_ID}`, {
                method: "PATCH", ...json({ attack: 200, skills: [] }, access)
            });
            expect(edit.status).toBe(200);
        };
        const previous = await app.request("/squad-cats", { headers: { Cookie: access } });
        expect((await previous.json())[0]).toMatchObject({ attack: 120, skills: [{ id: SKILL_ID }] });
        afterCatsRead = undefined;
        const current = await app.request("/squad-cats", { headers: { Cookie: access } });
        expect((await current.json())[0]).toMatchObject({ attack: 200, skills: [] });
    });
    it.each(["PUT", "PATCH"])("creates named skins and updates percentages through %s", async (method) => {
        const access = await login("manager");
        const createdResponse = await app.request("/squad-cat-skins", {
            method: "POST", ...json({ cat_id: CAT_ID.toUpperCase(), name: " Silver ", attack_percentage: 15.25 }, access)
        });
        expect(createdResponse.status).toBe(201);
        const skin = await createdResponse.json();
        expect(skin).toEqual({ id: expect.any(String), cat_id: CAT_ID, name: "Silver", attack_percentage: 15.25 });
        const duplicate = await app.request("/squad-cat-skins", {
            method: "POST", ...json({ cat_id: CAT_ID, name: "Silver", attack_percentage: 30 }, access)
        });
        expect(duplicate.status).toBe(409);
        expect(await duplicate.json()).toMatchObject({ code: "SQUAD_CAT_SKIN_NAME_ALREADY_EXISTS" });
        const changed = await app.request(`/squad-cat-skins/${skin.id}`, { method, ...json({ attack_percentage: 0 }, access) });
        expect(changed.status).toBe(200);
        expect(await changed.json()).toEqual({ ...skin, attack_percentage: 0 });
        const conflict = await app.request(`/squad-cat-skins/${skin.id}`, { method, ...json({ name: SKIN.name }, access) });
        expect(conflict.status).toBe(409);
        const catalog = await app.request("/squad-cat-skins", { headers: { Cookie: access } });
        expect(await catalog.json()).toEqual([SKIN, { ...skin, attack_percentage: 0 }]);
        const listed = await app.request("/squad-cats", { headers: { Cookie: access } });
        const [cat] = await listed.json();
        expect(cat.attack).toBe(CAT.attack);
        expect(cat.skins).toEqual([
            { id: SKIN.id, name: SKIN.name, attack_percentage: SKIN.attack_percentage },
            { id: skin.id, name: skin.name, attack_percentage: 0 }
        ]);
    });

    it("validates skin metadata and rejects unknown cats before creating a skin", async () => {
        const access = await login("manager");
        for (const skin of [
            {}, { ...SKIN, id: undefined, name: " " }, { cat_id: "invalid", name: "Skin", attack_percentage: 10 },
            { cat_id: CAT_ID, name: "Skin", attack_percentage: -1 }, { cat_id: CAT_ID, name: "Skin", attack_percentage: 1000 },
            { cat_id: CAT_ID, name: "Skin", attack_percentage: 1.234 }, { cat_id: CAT_ID, name: "Skin", attack_percentage: null },
            { cat_id: CAT_ID, name: "Skin", attack_percentage: "10" }, { cat_id: CAT_ID, name: "Skin", attack_percentage: 10, damage: 1 }
        ]) {
            const response = await app.request("/squad-cat-skins", { method: "POST", ...json(skin, access) });
            expect(response.status).toBe(400);
            expect(await response.json()).toMatchObject({ code: "VALIDATION_FAILED" });
        }

        for (const request of [
            { path: "/squad-cat-skins", method: "POST", data: { cat_id: SKILL_ID, name: "Skin", attack_percentage: 1 } }
        ]) {
            const response = await app.request(request.path, { method: request.method, ...json(request.data, access) });
            expect(response.status).toBe(404);
            expect(await response.json()).toMatchObject({ code: "SQUAD_CAT_NOT_FOUND" });
        }

        const reassigned = await app.request(`/squad-cat-skins/${SKIN_ID}`, { method: "PATCH", ...json({ cat_id: SKILL_ID }, access) });
        expect(reassigned.status).toBe(400);
        const empty = await app.request(`/squad-cat-skins/${SKIN_ID}`, { method: "PUT", ...json({}, access) });
        expect(empty.status).toBe(400);
        const missing = await app.request(`/squad-cat-skins/${SKILL_ID}`, { method: "PATCH", ...json({ name: "Ghost" }, access) });
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "SQUAD_CAT_SKIN_NOT_FOUND" });
        const catalog = await app.request("/squad-cat-skins", { headers: { Cookie: access } });
        expect(await catalog.json()).toEqual([SKIN]);
    });

    it("stores and replaces public WebP skin images by the skin UUID and cleans them when deleting metadata", async () => {
        const access = await login("manager");
        const path = `/squad-cat-skins/${SKIN_ID}/image`;
        const missing = await app.request(path);
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "SQUAD_CAT_SKIN_IMAGE_NOT_FOUND" });
        for (const [method, bytes] of [["PUT", WEBP_IMAGE], ["PATCH", REPLACEMENT_IMAGE]] as const) {
            const uploaded = await app.request(`/squad-cat-skins/${SKIN_ID.toUpperCase()}/image`, {
                method, headers: { Cookie: access, "Content-Type": "image/webp" }, body: new Uint8Array(bytes)
            });
            expect(uploaded.status).toBe(204);
            const image = await app.request(path);
            expect(image.status).toBe(200);
            expect(image.headers.get("Content-Type")).toBe("image/webp");
            expect(image.headers.get("Cache-Control")).toBe("no-store");
            expect(image.headers.get("X-Content-Type-Options")).toBe("nosniff");
            expect(Buffer.from(await image.arrayBuffer())).toEqual(bytes);
            expect(await readdir(join(imageDirectory, "skin-images"))).toEqual([SKIN_ID]);
        }

        for (const [id, contentType, bytes, status] of [
            [SKIN_ID, "image/png", WEBP_IMAGE, 400], [SKIN_ID, "image/jpeg", WEBP_IMAGE, 400],
            [SKIN_ID, "image/webp", Buffer.from("bad"), 400],
            [SKIN_ID, "image/webp", Buffer.alloc(CHARACTER_IMAGE_MAX_BYTES + 1), 413],
            [SKILL_ID, "image/webp", WEBP_IMAGE, 404]
        ] as const) {
            expect((await app.request(`/squad-cat-skins/${id}/image`, {
                method: "PUT", headers: { Cookie: access, "Content-Type": contentType }, body: new Uint8Array(bytes)
            })).status).toBe(status);
        }

        const deleted = await app.request(`/squad-cat-skins/${SKIN_ID}`, { method: "DELETE", headers: { Cookie: access } });
        expect(deleted.status).toBe(200);
        expect(await deleted.json()).toEqual({ id: SKIN_ID });
        expect(await readdir(join(imageDirectory, "skin-images"))).toEqual([]);
        const image = await app.request(path);
        expect(image.status).toBe(404);
        expect(await image.json()).toMatchObject({ code: "SQUAD_CAT_SKIN_NOT_FOUND" });
        const listed = await app.request("/squad-cats", { headers: { Cookie: access } });
        expect((await listed.json())[0]).toMatchObject({ id: CAT_ID, skins: [] });
    });

    it("keeps skin identity and image after editing its name and attack bonus", async () => {
        const access = await login("manager");
        const path = `/squad-cat-skins/${SKIN_ID}/image`;
        expect((await app.request(path, {
            method: "PUT", headers: { Cookie: access, "Content-Type": "image/webp" }, body: new Uint8Array(WEBP_IMAGE)
        })).status).toBe(204);
        const updated = await app.request(`/squad-cat-skins/${SKIN_ID}`, {
            method: "PUT", ...json({ name: "Obsidian", attack_percentage: 7.5 }, access)
        });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toEqual({ ...SKIN, name: "Obsidian", attack_percentage: 7.5 });
        const listed = await app.request("/squad-cats", { headers: { Cookie: access } });
        expect((await listed.json())[0].skins).toEqual([{ id: SKIN_ID, name: "Obsidian", attack_percentage: 7.5 }]);
        expect(Buffer.from(await (await app.request(path)).arrayBuffer())).toEqual(WEBP_IMAGE);
        expect(await readdir(join(imageDirectory, "skin-images"))).toEqual([SKIN_ID]);
    });

    it("removes a deleted cat's skins and both image types while preserving database ownership", async () => {
        const access = await login("manager");
        for (const path of [`/squad-cats/${CAT_ID}/image`, `/squad-cat-skins/${SKIN_ID}/image`]) {
            expect((await app.request(path, {
                method: "PUT", headers: { Cookie: access, "Content-Type": "image/webp" }, body: new Uint8Array(WEBP_IMAGE)
            })).status).toBe(204);
        }

        expect((await app.request(`/squad-cats/${CAT_ID}`, { method: "DELETE", headers: { Cookie: access } })).status).toBe(200);
        expect(await readdir(join(imageDirectory, "skin-images"))).toEqual([]);
        expect(await readdir(imageDirectory)).toEqual(["skin-images"]);
        const catalog = await app.request("/squad-cat-skins", { headers: { Cookie: access } });
        expect(await catalog.json()).toEqual([]);
        const image = await app.request(`/squad-cat-skins/${SKIN_ID}/image`);
        expect(image.status).toBe(404);
        expect(await image.json()).toMatchObject({ code: "SQUAD_CAT_SKIN_NOT_FOUND" });
    });

    it.each(["admin", "cvz", "scoped"])("requires both roles for cat and skin management: %s", async (username) => {
        const access = await login(username);
        for (const [path, method] of [
            ["/squad-cats", "POST"], [`/squad-cats/${CAT_ID}`, "PUT"], [`/squad-cats/${CAT_ID}`, "PATCH"], [`/squad-cats/${CAT_ID}`, "DELETE"],
            [`/squad-cats/${CAT_ID}/image`, "PUT"], [`/squad-cats/${CAT_ID}/image`, "PATCH"],
            ["/squad-cat-skins", "GET"], ["/squad-cat-skins", "POST"], [`/squad-cat-skins/${SKIN_ID}`, "PUT"],
            [`/squad-cat-skins/${SKIN_ID}`, "PATCH"], [`/squad-cat-skins/${SKIN_ID}`, "DELETE"],
            [`/squad-cat-skins/${SKIN_ID}/image`, "PUT"], [`/squad-cat-skins/${SKIN_ID}/image`, "PATCH"]
        ]) {
            const response = await app.request(path, { method, ...(method === "GET" ? { headers: { Cookie: access } } : json({ name: "Denied" }, access)) });
            expect(response.status).toBe(403);
            expect(await response.json()).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
        }
    });

    it("requires authentication and the trusted origin for skin writes and removes the old cat route", async () => {
        expect((await app.request("/squad-cat-skins")).status).toBe(401);
        expect((await app.request(`/squad-cat-skins/${SKIN_ID}/image`, { method: "PUT" })).status).toBe(401);
        const access = await login("manager");
        const response = await app.request("/squad-cat-skins", {
            method: "POST", headers: { Cookie: access, Origin: "https://untrusted.example", "Content-Type": "application/json" },
            body: JSON.stringify({ cat_id: CAT_ID, name: "Skin", attack_percentage: 5 })
        });
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({ code: "ORIGIN_NOT_ALLOWED" });
        expect((await app.request("/battle-cats", { headers: { Cookie: access } })).status).toBe(404);
    });

});
