export const FOLLOW_UP_STATUSES = ["لم يتم التواصل", "تم التواصل", "مهتم", "طلب عرض سعر", "متابعة لاحقًا", "مشكلة تحتاج معالجة", "لم يرد", "انتهت المتابعة", "طلب وقف التواصل"] as const;
export type FollowUp = {
  owner: string; lastContact: string; status: typeof FOLLOW_UP_STATUSES[number];
  needs: string; nextAction: string; nextDate: string;
};
const PREFIX = "CRM_FOLLOWUP_V1:";
export function emptyFollowUp(): FollowUp {
  return { owner: "", lastContact: "", status: "لم يتم التواصل", needs: "", nextAction: "", nextDate: "" };
}
export function validDate(value: string) {
  return value === "" || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);
}
export function isFollowUp(value: unknown): value is FollowUp {
  if (!value || typeof value !== "object") return false;
  const v = value as FollowUp;
  return typeof v.owner === "string" && v.owner.length <= 100 &&
    typeof v.status === "string" && FOLLOW_UP_STATUSES.includes(v.status) &&
    typeof v.needs === "string" && v.needs.length <= 2000 &&
    typeof v.nextAction === "string" && v.nextAction.length <= 1000 &&
    typeof v.lastContact === "string" && validDate(v.lastContact) &&
    typeof v.nextDate === "string" && validDate(v.nextDate) &&
    (!v.nextDate || !v.lastContact || v.nextDate >= v.lastContact);
}
export function getFollowUp(notes: string | null): FollowUp {
  const line = notes?.split(/\r?\n/).find((line) => line.startsWith(PREFIX));
  if (line) try { const value: unknown = JSON.parse(line.slice(PREFIX.length)); if (isFollowUp(value)) return value; } catch { /* Older notes stay readable. */ }
  return emptyFollowUp();
}
export function visibleNotes(notes: string | null) {
  return (notes ?? "").split(/\r?\n/).filter((line) => !line.startsWith(PREFIX)).join("\n").trimEnd();
}
export function saveFollowUp(notes: string | null, followUp: FollowUp) {
  const original = visibleNotes(notes);
  return `${original}${original ? "\n" : ""}${PREFIX}${JSON.stringify(followUp)}`;
}
export function tripoliToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function isDue(followUp: FollowUp, today: string) {
  return Boolean(followUp.nextDate && followUp.nextDate <= today && !["طلب وقف التواصل", "انتهت المتابعة"].includes(followUp.status));
}
