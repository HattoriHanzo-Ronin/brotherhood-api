export type CvzClanData = {
    last_updated: string;
    experience_contributed: string;
    is_officer: boolean;
    last_officer_date: string | null;
    max_wave: number;
    max_power: string;
};
export type CvzClanMember = CvzClanData & { user_id: string };
export type CvzClanMemberData = Pick<CvzClanData, "experience_contributed" | "is_officer" | "max_wave" | "max_power">;
export type CreateCvzClanMember = CvzClanMemberData & { user_id: string };
export type CreateCvzClanMemberParams<Transaction> = { member: CreateCvzClanMember; clientTx: Transaction };
export type UpdateCvzClanMemberParams<Transaction> = { userId: string; data: Partial<CvzClanMemberData>; clientTx: Transaction };
