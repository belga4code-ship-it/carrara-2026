export const VIP_CUSTOMER_SOURCE = "فرع السبعة - تبع موظف محمد الشبه";
export const VIP_CUSTOMER_MARKER = `مصدر البيانات: ${VIP_CUSTOMER_SOURCE}`;
export const MALEK_CUSTOMER_SOURCE = "فرع السبعة - تبع موظف مالك قمر";
export const CUSTOMER_SOURCES = [VIP_CUSTOMER_SOURCE, MALEK_CUSTOMER_SOURCE] as const;

type SourceRecord = { notes: string | null; has_problem: boolean };

export function isCustomerRecord(item: SourceRecord) {
  if (item.notes?.split(/\r?\n/).includes("نوع السجل: استبيان رأي العملاء")) return false;
  return CUSTOMER_SOURCES.some((source) => item.notes?.split(/\r?\n/).includes(`مصدر البيانات: ${source}`));
}

export function getResponseSource(item: SourceRecord) {
  const customerSource = CUSTOMER_SOURCES.find((source) => item.notes?.split(/\r?\n/).includes(`مصدر البيانات: ${source}`));
  if (customerSource) return customerSource;
  if (item.notes?.includes("تقييم تجربة الفرع:")) return "استبيان الفروع";
  return "المعرض";
}

export function getCustomerEmployee(item: SourceRecord) {
  return getResponseSource(item) === MALEK_CUSTOMER_SOURCE ? "مالك قمر" : "محمد الشبه";
}

export function getRecordType(item: SourceRecord) {
  return isCustomerRecord(item) ? "قاعدة عملاء" : item.has_problem ? "شكوى" : "استبيان";
}
