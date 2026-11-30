export const VIP_CUSTOMER_SOURCE = "فرع السبعة - تبع موظف محمد الشبه";
export const VIP_CUSTOMER_MARKER = `مصدر البيانات: ${VIP_CUSTOMER_SOURCE}`;

type SourceRecord = { notes: string | null; has_problem: boolean };

export function isCustomerRecord(item: SourceRecord) {
  return item.notes?.split(/\r?\n/).some((line) => line === VIP_CUSTOMER_MARKER) ?? false;
}

export function getResponseSource(item: SourceRecord) {
  if (isCustomerRecord(item)) return VIP_CUSTOMER_SOURCE;
  if (item.notes?.includes("تقييم تجربة الفرع:")) return "استبيان الفروع";
  return "المعرض";
}

export function getRecordType(item: SourceRecord) {
  return isCustomerRecord(item) ? "قاعدة عملاء" : item.has_problem ? "شكوى" : "استبيان";
}
