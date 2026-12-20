import type SquadCatsFacade from "../squad-cats-facade.js";
import type { SquadCatsFacadeDependencies } from "../../types/squad-cats/default-squad-cats-facade.js";
import type { SquadCatId } from "../../types/squad-cats/squad-cats-model.js";
import type { CreateSquadCatFacadeParams, UpdateSquadCatFacadeParams } from "../../types/squad-cats/squad-cats-facade.js";
import type { SaveCharacterImageParams } from "../../types/character-images/character-images-service.js";
import LOG_EVENT from "../../config/log-events.js";
import Logger from "../../utils/logger/logger.js";

/**
 * Default squad cats facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatsFacade<Transaction> implements SquadCatsFacade {
    private static readonly LOGGER = Logger.getLogger(DefaultSquadCatsFacade);

    constructor(private readonly dependencies: SquadCatsFacadeDependencies<Transaction>) {}

    async getAll() {
        const { squadCatsService, squadCatSkillsService, squadCatSkinsService, squadCatsMapper, readSnapshot } = this.dependencies;
        const { cats, skills, skins } = await readSnapshot(async (clientTx) => {
            const cats = await squadCatsService.getAll({ clientTx });
            const skills = await squadCatSkillsService.getByCats({ clientTx, catIds: cats.map(({ id }) => id) });
            const skins = await squadCatSkinsService.getByCats({ clientTx, catIds: cats.map(({ id }) => id) });
            return { cats, skills, skins };
        });
        return squadCatsMapper.catsToDomain({ cats, skills, skins });
    }

    create({ cat: { skills, ...cat } }: CreateSquadCatFacadeParams) {
        const { squadCatsService, squadCatSkillsService, squadCatsMapper, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const created = await squadCatsService.create({ clientTx, cat });
            const savedSkills = await squadCatSkillsService.createMany({ clientTx, catId: created.id, skills });
            return squadCatsMapper.catToDomain({ cat: created, skills: savedSkills, skins: [] });
        });
    }

    update({ id, data: { skills, ...data } }: UpdateSquadCatFacadeParams) {
        const { squadCatsService, squadCatSkillsService, squadCatSkinsService, squadCatsMapper, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const updated = await squadCatsService.update({ clientTx, id, data });
            const savedSkills = skills === undefined
                ? await squadCatSkillsService.getByCats({ clientTx, catIds: [id] })
                : await squadCatSkillsService.replace({ clientTx, catId: id, skills });
            const skins = await squadCatSkinsService.getByCats({ clientTx, catIds: [updated.id] });
            return squadCatsMapper.catToDomain({ cat: updated, skills: savedSkills, skins });
        });
    }

    getImage({ id }: SquadCatId) {
        const { squadCatsService, squadCatImagesService, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            const cat = await squadCatsService.getById({ id, clientTx });
            return squadCatImagesService.get(cat);
        });
    }

    saveImage({ id, bytes, contentType }: SaveCharacterImageParams) {
        const { squadCatsService, squadCatImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const cat = await squadCatsService.getById({ id, clientTx, lock: true });
            await squadCatImagesService.save({ ...cat, bytes, contentType });
        });
    }

    async delete({ id }: SquadCatId) {
        const { squadCatsService, squadCatSkinsService, squadCatImagesService, squadCatSkinImagesService, tx } = this.dependencies;
        const { deleted, skins } = await tx(async (clientTx) => {
            const cat = await squadCatsService.getById({ id, clientTx, lock: true });
            const skins = await squadCatSkinsService.getByCats({ clientTx, catIds: [cat.id] });
            const deleted = await squadCatsService.delete({ id: cat.id, clientTx });
            return { deleted, skins };
        });
        const images = [
            { id: deleted.id, service: squadCatImagesService },
            ...skins.map(({ id }) => ({ id, service: squadCatSkinImagesService }))
        ];
        for (const { id, service } of images) {
            try {
                await service.delete({ id });
            } catch (error) {
                DefaultSquadCatsFacade.LOGGER.error({
                    event: LOG_EVENT.characterImageCleanupFailed, message: "Failed to remove an image after deleting a squad cat",
                    context: `Squad cat: ${deleted.id}\nImage: ${id}`, error
                });
            }
        }

        return deleted;
    }
}
