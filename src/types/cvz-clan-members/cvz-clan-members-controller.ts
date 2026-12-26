import type { RequestHandler } from "express";
import type CvzClanMembersFacade from "../../facades/cvz-clan-members-facade.js";
import type { CreateCvzClanMember, CvzClanMember, CvzClanMemberData } from "./cvz-clan-members-model.js";

export type CvzClanMembersControllerDependencies = { cvzClanMembersFacade: CvzClanMembersFacade };
export type CreateCvzClanMemberHandler = RequestHandler<Record<string, never>, CvzClanMember, CreateCvzClanMember>;
export type UpdateCvzClanMemberHandler = RequestHandler<{ id: string }, CvzClanMember, Partial<CvzClanMemberData>>;
