import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getOpinionCampaign, OPINION_RATINGS, OPINION_RECORD_MARKER } from "@/lib/customer-opinion";
import { whatsappPhone } from "@/lib/phone";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: "بيانات الاستبيان غير صالحة" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, error: "بيانات الاستبيان غير صالحة" }, { status: 400 });
  const text = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const campaign = getOpinionCampaign(text("campaign"));
  const rating = (key: string, optional = false) => OPINION_RATINGS.some((value) => value === text(key)) || (optional && text(key) === "لم أجرب");
  if (!campaign || !rating("overall") || !rating("service", true) || !rating("quality", true) || !rating("price", true)) {
    return NextResponse.json({ success: false, error: "اختر إجابة لكل سؤال وافتح رابط الاستبيان الخاص بك" }, { status: 400 });
  }
  const phone = text("phone") ? whatsappPhone(text("phone")) : "";
  if (phone === null || text("name").length > 255 || text("comments").length > 2000) {
    return NextResponse.json({ success: false, error: "راجع رقم الهاتف وطول الملاحظة" }, { status: 400 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // This validated server endpoint allows anonymous opinions without requiring a phone.
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ success: false, error: "تعذر الاتصال بالخادم" }, { status: 503 });
  const notes = [
    `مصدر البيانات: ${campaign.source}`, OPINION_RECORD_MARKER,
    `حملة الاستبيان: ${campaign.id}`, `الموظف المسؤول: ${campaign.employee}`,
    `تقييم الشركة: ${text("overall")}`,
    text("comments") ? `ملاحظة العميل: ${text("comments").replace(/\r?\n/g, " ")}` : "",
  ].filter(Boolean).join("\n");
  try {
    const { error } = await createClient(url, key).from("survey_responses").insert({
      full_name: text("name") || "عميل قرارة", phone, branch: "السبعة", has_problem: false,
      notes, quality_rating: text("quality") === "لم أجرب" ? null : text("quality"),
      sales_contact: text("service") === "لم أجرب" ? null : text("service"),
      price_rating: text("price") === "لم أجرب" ? null : text("price"), interests: [],
    });
    if (error) return NextResponse.json({ success: false, error: "تعذر حفظ رأيك، حاول مرة أخرى" }, { status: 500 });
    return NextResponse.json({ success: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "تعذر الاتصال بالخادم، حاول مرة أخرى" }, { status: 500 });
  }
}
