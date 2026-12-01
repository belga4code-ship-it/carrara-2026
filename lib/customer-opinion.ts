import { MALEK_CUSTOMER_SOURCE, VIP_CUSTOMER_SOURCE } from "./response-source";

export const OPINION_RECORD_MARKER = "نوع السجل: استبيان رأي العملاء";
export const OPINION_RATINGS = ["ممتاز", "جيد", "متوسط", "ضعيف"] as const;
export const OPINION_CAMPAIGNS = [
  { id: "shobah", source: VIP_CUSTOMER_SOURCE, employee: "محمد الشبه" },
  { id: "malek", source: MALEK_CUSTOMER_SOURCE, employee: "مالك قمر" },
] as const;
export function getOpinionCampaign(value: string) {
  return OPINION_CAMPAIGNS.find((campaign) => campaign.id === value);
}
export function getOpinionPath(source: string) {
  const campaign = OPINION_CAMPAIGNS.find((campaign) => campaign.source === source);
  return campaign ? `/opinion?campaign=${campaign.id}` : null;
}
