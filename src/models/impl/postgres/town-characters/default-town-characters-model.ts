import type { IDatabase, ITask } from "pg-promise";
import type TownCharactersModel from "../../../town-characters-model.js";
import type { GetAllTownCharactersParams, CreateTownCharacterParams, DeleteTownCharacterParams, GetTownCharacterParams, TownCharacter, TownCharacterId, UpdateTownCharacterParams } from "../../../../types/town-characters/town-characters-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import TOWN_CHARACTERS_COLUMNS from "./columns.js";

const { basicInfo, insert } = TOWN_CHARACTERS_COLUMNS;

/**
 * Default PostgreSQL town characters model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultTownCharactersModel implements TownCharactersModel<ITask<unknown>> {
    constructor(private readonly db: IDatabase<unknown>) {}

    getAll(params?: GetAllTownCharactersParams<ITask<unknown>>) {
        return (params?.clientTx ?? this.db).any<TownCharacter>(`select ${basicInfo.names} from town_characters order by name`);
    }

    insert({ clientTx, character }: CreateTownCharacterParams<ITask<unknown>>) {
        return clientTx.one<TownCharacter>(
            PostgresClient.helpers().insert(character, insert) + ` returning ${basicInfo.names}`
        );
    }

    update({ clientTx, id, data: { name } }: UpdateTownCharacterParams<ITask<unknown>>) {
        return clientTx.oneOrNone<TownCharacter>(
            `update town_characters set name = coalesce($2, name) where id = $1 returning ${basicInfo.names}`, [id, name]
        );
    }

    getById({ clientTx, id, lock = false }: GetTownCharacterParams<ITask<unknown>>) {
        return clientTx.oneOrNone<TownCharacterId>(
            `select id from town_characters where id = $1${lock ? " for key share" : ""}`, [id]
        );
    }

    delete({ clientTx, id }: DeleteTownCharacterParams<ITask<unknown>>) {
        return clientTx.oneOrNone<TownCharacterId>("delete from town_characters where id = $1 returning id", [id]);
    }
}
