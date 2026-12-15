import { AHMED_CUSTOMER_SOURCE, KHALIFA_CUSTOMER_SOURCE, MALEK_CUSTOMER_SOURCE, VIP_CUSTOMER_SOURCE } from "./response-source";

export const OPINION_RECORD_MARKER = "نوع السجل: استبيان رأي العملاء";
export const OPINION_RATINGS = ["راضٍ جدًا", "راضٍ", "محايد", "غير راضٍ", "غير راضٍ تمامًا"] as const;
export const OPINION_EXPERIENCES = ["شراء", "زيارة واستفسار", "طلب عرض سعر", "ما تعاملتش بعد"] as const;
export const OPINION_REASONS = ["التعامل", "تأخير الخدمة", "الجودة", "الأسعار", "عدم توفر الخامة", "سبب آخر"] as const;
export type OpinionRatingKey = "overall" | "service" | "quality" | "price";
export type OpinionQuestion = { key: OpinionRatingKey; label: string; allowNotTried: boolean };
export function opinionQuestions(experience: string): OpinionQuestion[] {
  if (!OPINION_EXPERIENCES.some((value) => value === experience) || experience === "ما تعاملتش بعد") return [];
  return [
    { key: "overall", label: "قداش أنت راضي على تجربتك العامة مع قرارة؟", allowNotTried: false },
    { key: "service", label: "قداش أنت راضي على تعامل الموظفين وخدمتهم؟", allowNotTried: true },
    ...(experience === "شراء" ? [{ key: "quality" as const, label: "قداش أنت راضي على جودة المنتجات؟", allowNotTried: true }] : []),
    { key: "price", label: "قداش أنت راضي على القيمة اللي تحصل عليها مقابل السعر؟", allowNotTried: true },
  ];
}
export function hasNegativeOpinion(experience: string, answers: Record<OpinionRatingKey, string>) {
  return opinionQuestions(experience).some(({ key }) => answers[key] === "غير راضٍ" || answers[key] === "غير راضٍ تمامًا");
}
export const OPINION_CAMPAIGNS = [
  { id: "shobah", source: VIP_CUSTOMER_SOURCE, branch: "السبعة", employee: "محمد الشبه" },
  { id: "malek", source: MALEK_CUSTOMER_SOURCE, branch: "السبعة", employee: "مالك قمر" },
  { id: "ahmed", source: AHMED_CUSTOMER_SOURCE, branch: "السبعة VIP", employee: "أحمد أبو زقية" },
  { id: "khalifa", source: KHALIFA_CUSTOMER_SOURCE, branch: "السبعة VIP", employee: "خليفة عمار" },
] as const;
export function getOpinionCampaign(value: string) {
  return OPINION_CAMPAIGNS.find((campaign) => campaign.id === value);
}
export function getOpinionPath(source: string) {
  const campaign = OPINION_CAMPAIGNS.find((campaign) => campaign.source === source);
  return campaign ? `/opinion?campaign=${campaign.id}` : null;
}
