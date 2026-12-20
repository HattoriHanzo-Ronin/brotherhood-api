import pgPromise, { type IDatabase, type ITask } from "pg-promise";
import type TownCharactersModel from "../../../town-characters-model.js";
import type { GetAllTownCharactersParams, CreateTownCharacterParams, DeleteTownCharacterParams, GetTownCharacterParams, TownCharacter, TownCharacterId, UpdateTownCharacterParams } from "../../../../types/town-characters/town-characters-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import TOWN_CHARACTERS_COLUMNS from "./columns.js";

const { projection, insert, update } = TOWN_CHARACTERS_COLUMNS;

/**
 * Default PostgreSQL town characters model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultTownCharactersModel implements TownCharactersModel<ITask<unknown>> {
    constructor(private readonly db: IDatabase<unknown>) {}

    getAll(params?: GetAllTownCharactersParams<ITask<unknown>>) {
        return (params?.clientTx ?? this.db).any<TownCharacter>(`select ${projection} from town_characters order by name`);
    }

    insert({ clientTx, character }: CreateTownCharacterParams<ITask<unknown>>) {
        return clientTx.one<TownCharacter>(
            PostgresClient.helpers().insert(character, insert) + ` returning ${projection}`
        );
    }

    update({ clientTx, id, data }: UpdateTownCharacterParams<ITask<unknown>>) {
        const statement = Object.values(data).some((value) => value !== undefined)
            ? PostgresClient.helpers().update(data, update)
            : "update town_characters set name = name";
        return clientTx.oneOrNone<TownCharacter>(statement + pgPromise.as.format(` where id = $1 returning ${projection}`, [id]));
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
