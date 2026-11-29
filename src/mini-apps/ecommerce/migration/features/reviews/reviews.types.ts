import type { Review } from "../../shared/types";

export type ReviewFormValue = { rating: number; body: string };
export type ReviewRecord = Review;
export type ReviewModerationValue = { visible: boolean };
