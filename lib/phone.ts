/** Normalize user-entered digits without changing the stored source value. */
export function phoneDigits(value: string) {
  return value
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/\D/g, "");
}

export function whatsappPhone(value: string): string | null {
  let digits = phoneDigits(value);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("218")) {
    let local = digits.slice(3);
    if (local.startsWith("0")) local = local.slice(1);
    return /^9[1-4]\d{7}$/.test(local) ? `218${local}` : null;
  }
  if (/^0?9[1-4]/.test(digits)) {
    const local = digits.startsWith("0") ? digits.slice(1) : digits;
    return /^9[1-4]\d{7}$/.test(local) ? `218${local}` : null;
  }
  // Keep international numbers in their supplied country code; never prepend 218.
  return /^[1-9]\d{6,14}$/.test(digits) ? digits : null;
}

export function displayPhone(value: string) {
  const normalized = whatsappPhone(value);
  return normalized?.startsWith("218") ? `0${normalized.slice(3)}` : value;
}
