import pgPromise from "pg-promise";
import type { SquadCatSkillInsert } from "../../../../types/squad-cat-skills/squad-cat-skills-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "squad_cat_skills";
const NUMERIC_COLUMNS = [
    { name: "cooldown" },
    { name: "damage_multiplier" },
    { name: "damage_duration" },
    { name: "stun_duration" },
    { name: "slow_percentage" },
    { name: "slow_duration" },
    { name: "poison_percentage" },
    { name: "poison_duration" },
    { name: "burn_percentage" },
    { name: "burn_duration" },
    { name: "knockback_duration" },
    { name: "enemy_attack_reduction" },
    { name: "enemy_attack_reduction_duration" },
    { name: "enemy_damage_taken_bonus" },
    { name: "enemy_damage_taken_duration" },
    { name: "squad_attack_bonus" },
    { name: "squad_attack_duration" },
    { name: "squad_attack_max_bonus" },
    { name: "squad_attack_speed_bonus" },
    { name: "squad_attack_speed_duration" },
    { name: "squad_attack_speed_max_bonus" },
    { name: "squad_critical_bonus" },
    { name: "squad_critical_duration" },
    { name: "squad_cooldown_reduction" },
    { name: "wall_repair_percentage" },
    { name: "wall_repair_duration" },
];
const DATA_COLUMNS = [{ name: "cat_id" }, { name: "name" }, ...NUMERIC_COLUMNS];
const SQUAD_CAT_SKILLS_COLUMNS = {
    insert: createColumnSet<SquadCatSkillInsert>(DATA_COLUMNS, TABLE),
    projection: [
        ...["id", "cat_id", "name"].map((name) => pgPromise.as.name(name)),
        ...NUMERIC_COLUMNS.map(({ name }) => pgPromise.as.name(name) + "::float8 as " + pgPromise.as.name(name))
    ].join(", ")
};

export default SQUAD_CAT_SKILLS_COLUMNS;
