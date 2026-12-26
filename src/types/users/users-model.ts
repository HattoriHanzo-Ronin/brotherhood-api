import type { CvzClanData } from "../cvz-clan-members/cvz-clan-members-model.js";

export type User = {
    id: string;
    username: string;
    password: string;
    active: boolean;
    main_account_id: string | null;
    created_at: Date;
    updated_at: Date;
};

export type UserBasicInfo = Omit<User, "password"> & { secondary_account_id: string | null; cvz_clan_data?: CvzClanData | null };

export type UserAuthentication = Pick<User, "id" | "username" | "active">;

export type UserInsert = Pick<User, "username" | "password" | "active"> & Partial<Pick<User, "main_account_id">>;

export type UserUpdate = Partial<UserInsert>;

export type UserId = Pick<User, "id">;

export type UserCredentials = Pick<UserInsert, "username" | "password">;
export type UserPasswordCheck = UserId & Pick<UserInsert, "password">;
export type PasswordCheckResult = Record<string, boolean>;
export type InsertUserParams<Transaction> = { clientTx: Transaction; user: UserInsert };
export type UpdateUserParams<Transaction> = { clientTx: Transaction; id: string; data: UserUpdate };

export type DeleteUserParams<Transaction> = UserId & { clientTx?: Transaction };

export type GetUserByIdParams<Transaction> = UserId & ({ clientTx?: Transaction; lock?: false } | { clientTx: Transaction; lock: true });

export type GetAllUsersParams<Transaction> = { clientTx: Transaction };
