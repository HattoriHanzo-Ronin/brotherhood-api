import type { RequestHandler } from "express";
import type SquadCatsFacade from "../../facades/squad-cats-facade.js";
import type { SquadCatSkillInput } from "../squad-cat-skills/squad-cat-skills-model.js";
import type { SquadCatData, SquadCatId } from "./squad-cats-model.js";
import type { SquadCatResponse } from "./squad-cats-facade.js";

export type CreateSquadCatRequest = SquadCatData & { skills: SquadCatSkillInput[] };
export type UpdateSquadCatRequest = Partial<CreateSquadCatRequest>;

export type SquadCatsControllerDependencies = { squadCatsFacade: SquadCatsFacade };
export type GetAllSquadCatsHandler = RequestHandler<Record<string, never>, SquadCatResponse[]>;
export type CreateSquadCatHandler = RequestHandler<Record<string, never>, SquadCatResponse, CreateSquadCatRequest>;
export type UpdateSquadCatHandler = RequestHandler<SquadCatId, SquadCatResponse, UpdateSquadCatRequest>;
export type GetSquadCatImageHandler = RequestHandler<SquadCatId, Buffer>;
export type SaveSquadCatImageHandler = RequestHandler<SquadCatId, void, Buffer>;
export type DeleteSquadCatHandler = RequestHandler<SquadCatId, SquadCatId>;
