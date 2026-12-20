import type { SquadCatSkinResponse } from "../squad-cat-skins/squad-cat-skins-model.js";
import type { SquadCatSkillData, SquadCatSkillResponse } from "../squad-cat-skills/squad-cat-skills-model.js";
import type { SquadCat, SquadCatData, SquadCatId } from "./squad-cats-model.js";

export type SquadCatResponse = SquadCat & { skills: SquadCatSkillResponse[]; skins: SquadCatSkinResponse[] };
export type CreateSquadCat = SquadCatData & { skills: SquadCatSkillData[] };
export type UpdateSquadCat = Partial<CreateSquadCat>;
export type CreateSquadCatFacadeParams = { cat: CreateSquadCat };
export type UpdateSquadCatFacadeParams = SquadCatId & { data: UpdateSquadCat };
