import { z } from "zod";
import ZodUtils from "../utils/zod-utils.js";

const { ERROR_MESSAGES: { typeRequired, emptyString, format, length } } = ZodUtils;

/**
 * Squad cat skill validation schemas
 *
 * @author HattoriHanzo-Ronin
 */
export default class SquadCatSkillsSchema {
    private static readonly DECIMAL_6_SCHEMA = z.number(typeRequired).min(-9999.99).max(9999.99).multipleOf(0.01);
    private static readonly DECIMAL_5_SCHEMA = z.number(typeRequired).min(-999.99).max(999.99).multipleOf(0.01);
    private static readonly SKILL_SCHEMA = z.object({
        name: z.string(typeRequired).trim().min(1, emptyString).max(100, length(100, "max"))
            .refine((name) => !name.includes("\0"), format),
        cooldown: SquadCatSkillsSchema.DECIMAL_6_SCHEMA,
        damage_multiplier: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        damage_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        stun_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        slow_percentage: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        slow_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        poison_percentage: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        poison_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        burn_percentage: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        burn_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        knockback_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        enemy_attack_reduction: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        enemy_attack_reduction_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        enemy_damage_taken_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        enemy_damage_taken_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        squad_attack_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        squad_attack_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        squad_attack_max_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        squad_attack_speed_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        squad_attack_speed_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        squad_attack_speed_max_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        squad_critical_bonus: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        squad_critical_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
        squad_cooldown_reduction: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        wall_repair_percentage: SquadCatSkillsSchema.DECIMAL_5_SCHEMA.nullable().default(null),
        wall_repair_duration: SquadCatSkillsSchema.DECIMAL_6_SCHEMA.nullable().default(null),
    });
    private static readonly SKILLS_SCHEMA = z.array(SquadCatSkillsSchema.SKILL_SCHEMA, typeRequired).refine(
        (skills) => new Set(skills.map(({ name }) => name)).size === skills.length,
        "Los nombres de las habilidades deben ser únicos"
    );

    /**
     * Returns the schema for a complete skill list
     *
     * @returns Skills schema
     */
    static getListSchema(): typeof SquadCatSkillsSchema.SKILLS_SCHEMA {
        return SquadCatSkillsSchema.SKILLS_SCHEMA;
    }
}
