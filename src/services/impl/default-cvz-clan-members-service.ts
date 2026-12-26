import type CvzClanMembersService from "../cvz-clan-members-service.js";
import type { CvzClanMembersServiceDependencies } from "../../types/cvz-clan-members/default-cvz-clan-members-service.js";
import type { CreateCvzClanMemberParams, UpdateCvzClanMemberParams } from "../../types/cvz-clan-members/cvz-clan-members-model.js";
import ApiError from "../../utils/error/api-error.js";
import API_ERROR from "../../config/errors.js";

/**
 * Default clan members service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzClanMembersService<Transaction> implements CvzClanMembersService<Transaction> {
    constructor(private readonly dependencies: CvzClanMembersServiceDependencies<Transaction>) {}

    async create(params: CreateCvzClanMemberParams<Transaction>) {
        try {
            return await this.dependencies.cvzClanMembersModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateCvzClanMemberParams<Transaction>) {
        try {
            const member = await this.dependencies.cvzClanMembersModel.update(params);
            if (!member) {
                throw new ApiError(404, API_ERROR.cvzClanMemberNotFound, "El miembro del clan no existe");
            }

            return member;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }
}
