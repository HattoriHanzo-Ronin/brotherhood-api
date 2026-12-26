import { DatabaseError } from "pg-protocol";
import API_ERROR from "../../../config/errors.js";
import ApiError from "../api-error.js";

const {
    cvzClanMemberAlreadyExists, userNotFound,
    userUsernameAlreadyExists, userMainAccountNotFound, userAccountLinkConflict,
    refreshTokenUserNotFound, invalidToken, authenticationRequired,
    cvzEventNotFound, townCharacterNameAlreadyExists, townCharacterNotFound, giftNameAlreadyExists,
    squadCatNotFound, squadCatNameAlreadyExists, squadCatSkillNameAlreadyExists, squadCatSkinNameAlreadyExists,
    forumGroupNameAlreadyExists, forumGroupNotFound, forumCategoryNameAlreadyExists, forumCategoryNotFound,
    forumThreadNotFound, forumInitialPostAlreadyExists
} = API_ERROR;

/**
 * Translates PostgreSQL constraint errors
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresErrors {
    private static readonly UNIQUE_VIOLATION = "23505";
    private static readonly FOREIGN_KEY_VIOLATION = "23503";
    private static readonly CHECK_VIOLATION = "23514";

    /**
     * Translates clan member constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static cvzClanMembers(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        ApiError.handle([
            { condition: error.code === PostgresErrors.UNIQUE_VIOLATION, message: "El usuario ya pertenece al clan", status: 409, apiError: cvzClanMemberAlreadyExists, cause: error },
            { condition: error.code === PostgresErrors.FOREIGN_KEY_VIOLATION && error.constraint === "clan_members_user_id_fkey", message: "El usuario no existe", status: 404, apiError: userNotFound, cause: error }
        ]);
    }

    /**
     * Translates user constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static users(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "users_main_account_id_fkey",
                message: "La cuenta principal no existe",
                status: 404,
                apiError: userMainAccountNotFound,
                cause: error
            },
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "users_main_account_id_key",
                message: "La cuenta principal ya tiene una cuenta secundaria",
                status: 409,
                apiError: userAccountLinkConflict,
                cause: error
            },
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION,
                message: "El nombre de usuario ya está en uso",
                status: 409,
                apiError: userUsernameAlreadyExists,
                cause: error
            }
        ]);
    }

    /**
     * Translates refresh token PostgreSQL errors
     *
     * @param error Caught error to translate
     */
    static refreshTokens(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.CHECK_VIOLATION && constraint === "refresh_tokens_user_active",
                message: "Token no válido",
                status: 401,
                apiError: invalidToken,
                cause: error
            },
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION,
                message: "El usuario no existe",
                status: 404,
                apiError: refreshTokenUserNotFound,
                cause: error
            }
        ]);
    }

    /**
     * Translates town character constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static townCharacters(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "town_characters_event_id_fkey",
                message: "El evento no existe", status: 404, apiError: cvzEventNotFound, cause: error
            },
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "town_characters_name_key",
                message: "El nombre del personaje ya está en uso",
                status: 409,
                apiError: townCharacterNameAlreadyExists,
                cause: error
            }
        ]);
    }

    /**
     * Translates shared gift constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static gifts(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        ApiError.handle([{
            condition: error.code === PostgresErrors.UNIQUE_VIOLATION && error.constraint === "gifts_name_key",
            message: "El nombre del regalo ya está en uso",
            status: 409,
            apiError: giftNameAlreadyExists,
            cause: error
        }]);
    }

    /**
     * Translates squad cat constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static squadCats(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([{
            condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "squad_cats_event_id_fkey",
            message: "El evento no existe", status: 404, apiError: cvzEventNotFound, cause: error
        }, {
            condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "squad_cats_name_key",
            message: "El nombre del gato de escuadrón ya está en uso",
            status: 409,
            apiError: squadCatNameAlreadyExists,
            cause: error
        }]);
    }

    /**
     * Translates squad cat skill constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static squadCatSkills(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "squad_cat_skills_cat_id_name_key",
                message: "El nombre de la habilidad ya está en uso para este gato",
                status: 409,
                apiError: squadCatSkillNameAlreadyExists,
                cause: error
            },
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "squad_cat_skills_cat_id_fk",
                message: "El gato de escuadrón no existe",
                status: 404,
                apiError: squadCatNotFound,
                cause: error
            }
        ]);
    }

    /**
     * Translates squad cat skin constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static squadCatSkins(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "squad_cat_skins_cat_id_name_key",
                message: "El nombre de la skin ya está en uso para este gato", status: 409,
                apiError: squadCatSkinNameAlreadyExists, cause: error
            },
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "squad_cat_skins_cat_id_fkey",
                message: "El gato de escuadrón no existe", status: 404, apiError: squadCatNotFound, cause: error
            }
        ]);
    }

    /**
     * Translates user character interaction constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static userCharacterInteractions(error: unknown): void {
        if (!(error instanceof DatabaseError) || error.code !== PostgresErrors.FOREIGN_KEY_VIOLATION) {
            return;
        }

        const { constraint } = error;
        ApiError.handle([
            {
                condition: constraint === "user_character_interactions_character_id_fkey",
                message: "El personaje no existe",
                status: 404,
                apiError: townCharacterNotFound,
                cause: error
            },
            {
                condition: constraint === "user_character_interactions_user_id_fkey",
                message: "No hay sesión",
                status: 401,
                apiError: authenticationRequired,
                cause: error
            }
        ]);
    }

    /**
     * Translates forum group constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static forumGroups(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "forum_groups_name_key",
                message: "El nombre del grupo ya está en uso", status: 409, apiError: forumGroupNameAlreadyExists, cause: error
            }
        ]);
    }

    /**
     * Translates forum category constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static forumCategories(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "forum_categories_group_id_name_key",
                message: "El nombre de la categoría ya está en uso en este grupo", status: 409, apiError: forumCategoryNameAlreadyExists, cause: error
            },
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "forum_categories_group_id_fkey",
                message: "El grupo no existe", status: 404, apiError: forumGroupNotFound, cause: error
            }
        ]);
    }

    /**
     * Translates forum thread constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static forumThreads(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "forum_threads_category_id_fkey",
                message: "La categoría no existe", status: 404, apiError: forumCategoryNotFound, cause: error
            }
        ]);
    }

    /**
     * Translates forum post constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static forumPosts(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code, constraint } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "forum_posts_thread_id_fkey",
                message: "El hilo no existe", status: 404, apiError: forumThreadNotFound, cause: error
            },
            {
                condition: code === PostgresErrors.FOREIGN_KEY_VIOLATION && constraint === "forum_posts_user_id_fkey",
                message: "No hay sesión", status: 401, apiError: authenticationRequired, cause: error
            },
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION && constraint === "forum_posts_thread_id_initial_idx",
                message: "El hilo ya tiene un post inicial", status: 409, apiError: forumInitialPostAlreadyExists, cause: error
            }
        ]);
    }
}
