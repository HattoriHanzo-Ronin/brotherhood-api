import type { SquadCat, SquadCatsByIdParams } from "../squad-cats/squad-cats-model.js";

export type SquadCatSkill = {
    id: string;
    cat_id: SquadCat["id"];
    name: string;
    cooldown: number;
    damage_multiplier: number | null;
    damage_duration: number | null;
    stun_duration: number | null;
    slow_percentage: number | null;
    slow_duration: number | null;
    poison_percentage: number | null;
    poison_duration: number | null;
    burn_percentage: number | null;
    burn_duration: number | null;
    knockback_duration: number | null;
    enemy_attack_reduction: number | null;
    enemy_attack_reduction_duration: number | null;
    enemy_damage_taken_bonus: number | null;
    enemy_damage_taken_duration: number | null;
    squad_attack_bonus: number | null;
    squad_attack_duration: number | null;
    squad_attack_max_bonus: number | null;
    squad_attack_speed_bonus: number | null;
    squad_attack_speed_duration: number | null;
    squad_attack_speed_max_bonus: number | null;
    squad_critical_bonus: number | null;
    squad_critical_duration: number | null;
    squad_cooldown_reduction: number | null;
    wall_repair_percentage: number | null;
    wall_repair_duration: number | null;
};

export type SquadCatSkillData = Omit<SquadCatSkill, "id" | "cat_id">;
export type SquadCatSkillInput = Pick<SquadCatSkillData, "name" | "cooldown"> & Partial<Omit<SquadCatSkillData, "name" | "cooldown">>;
export type SquadCatSkillResponse = Pick<SquadCatSkill, "id" | "name" | "cooldown"> & {
    [Field in keyof Omit<SquadCatSkillData, "name" | "cooldown">]?: number;
};
export type SquadCatSkillInsert = Omit<SquadCatSkill, "id">;
export type SquadCatSkillsByCatsParams<Transaction> = SquadCatsByIdParams & { clientTx: Transaction };
export type SaveSquadCatSkillsParams<Transaction> = {
    clientTx: Transaction;
    catId: SquadCat["id"];
    skills: SquadCatSkillData[];
};
export type UpsertSquadCatSkillsParams<Transaction> = { clientTx: Transaction; skills: SquadCatSkillInsert[] };
export type DeleteMissingSquadCatSkillsParams<Transaction> = {
    clientTx: Transaction;
    catId: SquadCat["id"];
    names: SquadCatSkill["name"][];
};
