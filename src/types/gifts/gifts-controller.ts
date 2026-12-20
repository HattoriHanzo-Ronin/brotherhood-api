import type { RequestHandler } from "express";
import type { GiftsResponse } from "./gifts-facade.js";
import type GiftsFacade from "../../facades/gifts-facade.js";
import type { Gift, GiftData, GiftId } from "./gifts-model.js";

export type GiftsControllerDependencies = { giftsFacade: GiftsFacade };
export type ListGiftsHandler = RequestHandler<Record<string, never>, GiftsResponse>;
export type CreateGiftHandler = RequestHandler<Record<string, never>, Gift, GiftData>;
export type UpdateGiftHandler = RequestHandler<GiftId, Gift, Partial<GiftData>>;
export type DeleteGiftHandler = RequestHandler<GiftId, GiftId>;
