import type { RequestHandler } from "express";
import type SquadCatSkinsFacade from "../../facades/squad-cat-skins-facade.js";
import type { SquadCatSkin, SquadCatSkinData, SquadCatSkinId, UpdateSquadCatSkinData } from "./squad-cat-skins-model.js";

export type SquadCatSkinsControllerDependencies = { squadCatSkinsFacade: SquadCatSkinsFacade };
export type GetAllSquadCatSkinsHandler = RequestHandler<Record<string, never>, SquadCatSkin[]>;
export type CreateSquadCatSkinHandler = RequestHandler<Record<string, never>, SquadCatSkin, SquadCatSkinData>;
export type UpdateSquadCatSkinHandler = RequestHandler<SquadCatSkinId, SquadCatSkin, UpdateSquadCatSkinData>;
export type DeleteSquadCatSkinHandler = RequestHandler<SquadCatSkinId, SquadCatSkinId>;
export type GetSquadCatSkinImageHandler = RequestHandler<SquadCatSkinId, Buffer>;
export type SaveSquadCatSkinImageHandler = RequestHandler<SquadCatSkinId, void, Buffer>;
