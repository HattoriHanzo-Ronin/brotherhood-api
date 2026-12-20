import type { SquadCatSkin, SquadCatSkinResponse } from "../types/squad-cat-skins/squad-cat-skins-model.js";
import type { SquadCatSkill, SquadCatSkillResponse } from "../types/squad-cat-skills/squad-cat-skills-model.js";
import type { SquadCatMapperParams, SquadCatsMapperParams } from "../types/squad-cats/squad-cats-mapper.js";
import type { SquadCatResponse } from "../types/squad-cats/squad-cats-facade.js";

export default interface SquadCatsMapper {
    /**
     * Maps a skill to its nested response
     *
     * @param skill Persisted skill
     * @returns Skill data
     */
    skillToDomain(skill: SquadCatSkill): SquadCatSkillResponse;

    /**
     * Maps a skin nested under its cat
     *
     * @param skin Persisted skin
     * @returns Skin name and attack percentage
     */
    skinToDomain(skin: SquadCatSkin): SquadCatSkinResponse;

    /**
     * Maps a squad cat with skills and skins
     *
     * @param params.cat Persisted cat
     * @param params.skins Cat skins
     * @param params.skills Associated skills
     * @returns Cat with skills and skins
     */
    catToDomain(params: SquadCatMapperParams): SquadCatResponse;

    /**
     * Maps squad cats with their skills and skins
     *
     * @param params.cats Persisted cats
     * @param params.skins Cat skins
     * @param params.skills Associated skills
     * @returns Cats with skills and skins
     */
    catsToDomain(params: SquadCatsMapperParams): SquadCatResponse[];
}
