export type Gift = { id: string; name: string; gems: number | null; gold: number | null };
export type GiftData = Omit<Gift, "id">;
export type GiftId = Pick<Gift, "id">;
export type GiftsByIdParams<Transaction> = { giftIds: string[]; clientTx: Transaction; lock?: boolean };
export type CreateGiftParams<Transaction> = { gift: GiftData; clientTx: Transaction };
export type UpdateGiftParams<Transaction> = GiftId & { data: Partial<GiftData>; clientTx: Transaction };
export type DeleteGiftParams<Transaction> = GiftId & { clientTx: Transaction };
export type GetAllGiftsParams<Transaction> = { clientTx: Transaction };
