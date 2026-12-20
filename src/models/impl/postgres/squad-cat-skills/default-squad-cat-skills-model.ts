import type { ITask } from "pg-promise";
import type SquadCatSkillsModel from "../../../squad-cat-skills-model.js";
import type {
    SquadCatSkill, SquadCatSkillsByCatsParams, DeleteMissingSquadCatSkillsParams, UpsertSquadCatSkillsParams
} from "../../../../types/squad-cat-skills/squad-cat-skills-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import SQUAD_CAT_SKILLS_COLUMNS from "./columns.js";

const { insert, projection } = SQUAD_CAT_SKILLS_COLUMNS;

/**
 * Default PostgreSQL squad cat skills model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatSkillsModel implements SquadCatSkillsModel<ITask<unknown>> {
    async getByCats({ catIds, clientTx }: SquadCatSkillsByCatsParams<ITask<unknown>>) {
        if (!catIds.length) {
            return [];
        }

        return clientTx.any<SquadCatSkill>(
            `select ${projection} from squad_cat_skills where cat_id in ($1:list) order by cat_id, name`, [catIds]
        );
    }

    upsertMany({ clientTx, skills }: UpsertSquadCatSkillsParams<ITask<unknown>>) {
        return clientTx.any<SquadCatSkill>(
            PostgresClient.helpers().insert(skills, insert) +
                ` on conflict (cat_id, name) do update set ${insert.assignColumns({ from: "excluded", skip: ["cat_id", "name"] })}
                   returning ${projection}`
        );
    }

    async deleteMissing({ clientTx, catId, names }: DeleteMissingSquadCatSkillsParams<ITask<unknown>>) {
        await clientTx.none("delete from squad_cat_skills where cat_id = $1 and name <> all($2::text[])", [catId, names]);
    }
}
