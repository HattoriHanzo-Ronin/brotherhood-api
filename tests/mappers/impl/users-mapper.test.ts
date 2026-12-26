import { describe, expect, it } from "vitest";
import DefaultUsersMapper from "../../../src/mappers/impl/default-users-mapper.js";
import type { UserBasicInfo } from "../../../src/types/users/users-model.js";
import type { CvzClanData } from "../../../src/types/cvz-clan-members/cvz-clan-members-model.js";

const USER: UserBasicInfo = {
    id: "3374f654-891e-4e8e-bbfb-e09cf75c3885", username: "member", active: true,
    main_account_id: null, secondary_account_id: null, created_at: new Date(), updated_at: new Date()
};

const CLAN_DATA: CvzClanData = {
    last_updated: "2026-12-26", experience_contributed: "9223372036854775807", max_power: "0",
    is_officer: false, last_officer_date: null, max_wave: 0
};

describe("Users clan data mapping", () => {
    it("omits missing clan data while retaining an existing membership and its nullable date", () => {
        for (const cvz_clan_data of [null, undefined, CLAN_DATA]) {
            const user = DefaultUsersMapper.userToDomain({ source: { ...USER, cvz_clan_data }, acl: { roles: ["CVZ"] } });
            if (cvz_clan_data) {
                expect(user.cvz_clan_data).toEqual(CLAN_DATA);
                expect(user.cvz_clan_data?.last_officer_date).toBeNull();
            } else {
                expect(user).not.toHaveProperty("cvz_clan_data");
            }

            expect(user.roles).toEqual(["CVZ"]);
            expect(user).not.toHaveProperty("main_account_id");
        }
    });

    it("includes clan data in bulk mapping and preserves linked accounts", () => {
        const users = DefaultUsersMapper.usersToDomain({
            users: [{ ...USER, cvz_clan_data: CLAN_DATA, main_account_id: USER.id }, { ...USER, cvz_clan_data: null }],
            aclByUser: new Map([[USER.id, { roles: ["CVZ"] }]])
        });
        expect(users[0]).toMatchObject({ cvz_clan_data: CLAN_DATA, main_account_id: USER.id });
        expect(users[1]).not.toHaveProperty("cvz_clan_data");
    });
});
