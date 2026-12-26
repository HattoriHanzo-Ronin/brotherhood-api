import type { CreateCvzClanMember, CvzClanMemberData } from "./cvz-clan-members-model.js";

export type CreateCvzClanMemberFacadeParams = { member: CreateCvzClanMember };
export type UpdateCvzClanMemberFacadeParams = { userId: string; data: Partial<CvzClanMemberData> };
