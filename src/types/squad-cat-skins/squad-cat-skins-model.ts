import type { SquadCatId } from "../squad-cats/squad-cats-model.js";

export type SquadCatSkin = { id: string; cat_id: SquadCatId["id"]; name: string; attack_percentage: number };
export type SquadCatSkinId = Pick<SquadCatSkin, "id">;
export type SquadCatSkinData = Omit<SquadCatSkin, "id">;
export type UpdateSquadCatSkinData = Partial<Pick<SquadCatSkinData, "name" | "attack_percentage">>;
export type SquadCatSkinResponse = Omit<SquadCatSkin, "cat_id">;
export type GetAllSquadCatSkinsParams<Transaction> = { clientTx: Transaction };
export type SquadCatSkinsByCatsParams<Transaction> = GetAllSquadCatSkinsParams<Transaction> & { catIds: SquadCatId["id"][] };
export type GetSquadCatSkinParams<Transaction> = SquadCatSkinId & { clientTx: Transaction; lock?: boolean };
export type CreateSquadCatSkinParams<Transaction> = { clientTx: Transaction; skin: SquadCatSkinData };
export type UpdateSquadCatSkinParams<Transaction> = SquadCatSkinId & { clientTx: Transaction; data: UpdateSquadCatSkinData };
export type DeleteSquadCatSkinParams<Transaction> = SquadCatSkinId & { clientTx: Transaction };
