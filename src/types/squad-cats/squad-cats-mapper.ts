import type { SquadCatSkin } from "../squad-cat-skins/squad-cat-skins-model.js";
import type { SquadCatSkill } from "../squad-cat-skills/squad-cat-skills-model.js";
import type { SquadCat } from "./squad-cats-model.js";

export type SquadCatMapperParams = { cat: SquadCat; skills: SquadCatSkill[]; skins: SquadCatSkin[] };
export type SquadCatsMapperParams = { cats: SquadCat[]; skills: SquadCatSkill[]; skins: SquadCatSkin[] };
