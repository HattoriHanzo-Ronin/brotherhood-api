import type { Gift, GiftData, GiftId } from "./gifts-model.js";

export type CreateGiftFacadeParams = { gift: GiftData };
export type UpdateGiftFacadeParams = GiftId & { data: Partial<GiftData> };
export type GiftsResponse = { version: string; data: Gift[] };
