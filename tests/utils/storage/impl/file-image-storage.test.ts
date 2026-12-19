import { mkdtemp, mkdir, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import FileImageStorage from "../../../../src/utils/storage/impl/file-image-storage.js";

const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("FileImageStorage", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(join(tmpdir(), "brotherhood-api-image-storage-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates entity folders and keeps identical identifiers isolated", async () => {
        const characters = new FileImageStorage({ imageDirectory: join(directory, "character-images"), maxBytes: 16 });
        const cats = new FileImageStorage({ imageDirectory: join(directory, "battle-cat-images"), maxBytes: 16 });
        await characters.save({ id: ID, bytes: Buffer.from("character") });
        await cats.save({ id: ID, bytes: Buffer.from("cat") });
        await cats.save({ id: ID, bytes: Buffer.from("replacement") });
        expect(await characters.get({ id: ID })).toEqual(Buffer.from("character"));
        expect(await cats.get({ id: ID })).toEqual(Buffer.from("replacement"));
        expect(await readdir(join(directory, "battle-cat-images"))).toEqual([ID]);
        await cats.delete({ id: ID });
        expect(await cats.get({ id: ID })).toBeNull();
        await cats.delete({ id: ID });
        expect(await characters.get({ id: ID })).toEqual(Buffer.from("character"));
    });

    it("cleans temporary files when replacement fails", async () => {
        await mkdir(join(directory, ID));
        const storage = new FileImageStorage({ imageDirectory: directory, maxBytes: 16 });
        await expect(storage.save({ id: ID, bytes: Buffer.from("cat") })).rejects.toThrow();
        expect(await readdir(directory)).toEqual([ID]);
    });

    it("rejects symbolic links and oversized stored images", async () => {
        const target = join(directory, "target");
        await writeFile(target, "image");
        await symlink(target, join(directory, ID));
        const storage = new FileImageStorage({ imageDirectory: directory, maxBytes: 4 });
        expect(await storage.get({ id: ID })).toBeNull();
        await storage.delete({ id: ID });
        await writeFile(join(directory, ID), "too large");
        await expect(storage.get({ id: ID })).rejects.toThrow("Stored image is invalid");
    });
});
