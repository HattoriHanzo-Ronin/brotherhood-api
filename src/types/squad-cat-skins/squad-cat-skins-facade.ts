import type { SquadCatSkinData, SquadCatSkinId, UpdateSquadCatSkinData } from "./squad-cat-skins-model.js";

export type CreateSquadCatSkinFacadeParams = { skin: SquadCatSkinData };
export type UpdateSquadCatSkinFacadeParams = SquadCatSkinId & { data: UpdateSquadCatSkinData };
