import type { SquadCatSkin } from "../../types/squad-cat-skins/squad-cat-skins-model.js";
import type { SquadCatSkill } from "../../types/squad-cat-skills/squad-cat-skills-model.js";
import type { SquadCatMapperParams, SquadCatsMapperParams } from "../../types/squad-cats/squad-cats-mapper.js";

/**
 * Default squad cats mapper
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatsMapper {
    static skillToDomain({
        id, name, cooldown, damage_multiplier,
        damage_duration, stun_duration, slow_percentage, slow_duration,
        poison_percentage, poison_duration, burn_percentage, burn_duration,
        knockback_duration, enemy_attack_reduction, enemy_attack_reduction_duration, enemy_damage_taken_bonus,
        enemy_damage_taken_duration, squad_attack_bonus, squad_attack_duration, squad_attack_max_bonus,
        squad_attack_speed_bonus, squad_attack_speed_duration, squad_attack_speed_max_bonus, squad_critical_bonus,
        squad_critical_duration, squad_cooldown_reduction, wall_repair_percentage, wall_repair_duration
    }: SquadCatSkill) {
        return {
            id, name, cooldown,
            ...(damage_multiplier !== null ? { damage_multiplier } : {}),
            ...(damage_duration !== null ? { damage_duration } : {}),
            ...(stun_duration !== null ? { stun_duration } : {}),
            ...(slow_percentage !== null ? { slow_percentage } : {}),
            ...(slow_duration !== null ? { slow_duration } : {}),
            ...(poison_percentage !== null ? { poison_percentage } : {}),
            ...(poison_duration !== null ? { poison_duration } : {}),
            ...(burn_percentage !== null ? { burn_percentage } : {}),
            ...(burn_duration !== null ? { burn_duration } : {}),
            ...(knockback_duration !== null ? { knockback_duration } : {}),
            ...(enemy_attack_reduction !== null ? { enemy_attack_reduction } : {}),
            ...(enemy_attack_reduction_duration !== null ? { enemy_attack_reduction_duration } : {}),
            ...(enemy_damage_taken_bonus !== null ? { enemy_damage_taken_bonus } : {}),
            ...(enemy_damage_taken_duration !== null ? { enemy_damage_taken_duration } : {}),
            ...(squad_attack_bonus !== null ? { squad_attack_bonus } : {}),
            ...(squad_attack_duration !== null ? { squad_attack_duration } : {}),
            ...(squad_attack_max_bonus !== null ? { squad_attack_max_bonus } : {}),
            ...(squad_attack_speed_bonus !== null ? { squad_attack_speed_bonus } : {}),
            ...(squad_attack_speed_duration !== null ? { squad_attack_speed_duration } : {}),
            ...(squad_attack_speed_max_bonus !== null ? { squad_attack_speed_max_bonus } : {}),
            ...(squad_critical_bonus !== null ? { squad_critical_bonus } : {}),
            ...(squad_critical_duration !== null ? { squad_critical_duration } : {}),
            ...(squad_cooldown_reduction !== null ? { squad_cooldown_reduction } : {}),
            ...(wall_repair_percentage !== null ? { wall_repair_percentage } : {}),
            ...(wall_repair_duration !== null ? { wall_repair_duration } : {})
        };
    }

    static skinToDomain({ id, name, attack_percentage }: SquadCatSkin) {
        return { id, name, attack_percentage };
    }

    static catToDomain({ cat, skills, skins }: SquadCatMapperParams) {
        return { ...cat, skills: skills.map(DefaultSquadCatsMapper.skillToDomain), skins: skins.map(DefaultSquadCatsMapper.skinToDomain) };
    }

    static catsToDomain({ cats, skills, skins }: SquadCatsMapperParams) {
        const skillsByCat = new Map<string, SquadCatSkill[]>();
        for (const skill of skills) {
            const catSkills = skillsByCat.get(skill.cat_id) ?? [];
            catSkills.push(skill);
            skillsByCat.set(skill.cat_id, catSkills);
        }

        const skinsByCat = new Map<string, SquadCatSkin[]>();
        for (const skin of skins) {
            const catSkins = skinsByCat.get(skin.cat_id) ?? [];
            catSkins.push(skin);
            skinsByCat.set(skin.cat_id, catSkins);
        }

        return cats.map((cat) => {
            return DefaultSquadCatsMapper.catToDomain({ cat, skills: skillsByCat.get(cat.id) ?? [], skins: skinsByCat.get(cat.id) ?? [] });
        });
    }
}
