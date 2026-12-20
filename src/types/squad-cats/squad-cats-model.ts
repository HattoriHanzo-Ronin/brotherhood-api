import type { CvzEvent } from "../cvz-events/cvz-events-model.js";
import type SQUAD_CAT_RARITY from "../../config/squad-cats.js";

export type SquadCatRarity = typeof SQUAD_CAT_RARITY[keyof typeof SQUAD_CAT_RARITY];
export type SquadCat = {
    id: string;
    name: string;
    rarity: SquadCatRarity;
    event_id: CvzEvent["id"] | null;
    event: CvzEvent | null;
    attack: number;
    attack_speed: number;
    critical_chance: number;
    attack_range: number;
};
export type SquadCatId = Pick<SquadCat, "id">;
export type SquadCatData = Omit<SquadCat, "id" | "event" | "event_id"> & Partial<Pick<SquadCat, "event_id">>;
export type SquadCatsByIdParams = { catIds: SquadCat["id"][] };
export type GetAllSquadCatsParams<Transaction> = { clientTx: Transaction };
export type GetSquadCatParams<Transaction> = SquadCatId & { clientTx: Transaction; lock?: boolean };
export type CreateSquadCatParams<Transaction> = { clientTx: Transaction; cat: SquadCatData };
export type UpdateSquadCatParams<Transaction> = SquadCatId & { clientTx: Transaction; data: Partial<SquadCatData> };
export type DeleteSquadCatParams<Transaction> = SquadCatId & { clientTx: Transaction };
