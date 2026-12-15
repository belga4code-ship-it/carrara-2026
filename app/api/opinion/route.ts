import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getOpinionCampaign, OPINION_RATINGS, OPINION_EXPERIENCES, OPINION_REASONS, OPINION_RECORD_MARKER, opinionQuestions, hasNegativeOpinion } from "@/lib/customer-opinion";
import { whatsappPhone } from "@/lib/phone";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ success: false, error: "بيانات الاستبيان غير صالحة" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, error: "بيانات الاستبيان غير صالحة" }, { status: 400 });
  const text = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
  const campaign = getOpinionCampaign(text("campaign"));
  const experience = text("experience");
  const questions = opinionQuestions(experience);
  if (!campaign || !OPINION_EXPERIENCES.some((value) => value === experience) ||
    !questions.every(({ key, allowNotTried }) => OPINION_RATINGS.some((value) => value === text(key)) || (allowNotTried && text(key) === "لم أجرب")) ||
    !["yes", "no"].includes(text("followUpConsent")) || (body.preview !== undefined && typeof body.preview !== "boolean")) {
    return NextResponse.json({ success: false, error: "راجع نوع التجربة وإجابات الأسئلة والموافقة على التواصل" }, { status: 400 });
  }
  const negative = hasNegativeOpinion(experience, { overall: text("overall"), service: text("service"), quality: text("quality"), price: text("price") });
  if (negative && !OPINION_REASONS.some((value) => value === text("reason"))) return NextResponse.json({ success: false, error: "اختر السبب الرئيسي لعدم الرضا" }, { status: 400 });
  const consent = text("followUpConsent") === "yes";
  const phone = consent ? whatsappPhone(text("phone")) : "";
  if (phone === null || text("name").length > 255 || text("comments").length > 2000 || text("reasonDetails").length > 1000) {
    return NextResponse.json({ success: false, error: "راجع رقم الهاتف وطول الملاحظة" }, { status: 400 });
  }
  // Preview validates the same fields and exits before any database operation.
  if (body.preview === true) return NextResponse.json({ success: true, preview: true }, { headers: { "Cache-Control": "no-store" } });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // This validated server endpoint allows anonymous opinions without requiring a phone.
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ success: false, error: "تعذر الاتصال بالخادم" }, { status: 503 });
  const notes = [
    `مصدر البيانات: ${campaign.source}`, OPINION_RECORD_MARKER,
    `حملة الاستبيان: ${campaign.id}`, `الموظف المسؤول: ${campaign.employee}`,
    "نسخة استبيان الرأي: 2", `نوع التجربة: ${experience}`,
    questions.some(({ key }) => key === "overall") ? `تقييم الشركة: ${text("overall")}` : "",
    negative ? `سبب عدم الرضا: ${text("reason")}` : "",
    negative && text("reasonDetails") ? `توضيح سبب عدم الرضا: ${text("reasonDetails").replace(/\r?\n/g, " ")}` : "",
    `موافقة على التواصل بشأن الملاحظة: ${consent ? "نعم" : "لا"}`,
    text("comments") ? `ملاحظة العميل: ${text("comments").replace(/\r?\n/g, " ")}` : "",
  ].filter(Boolean).join("\n");
  try {
    const { error } = await createClient(url, key).from("survey_responses").insert({
      full_name: text("name") || "عميل قرارة", phone, branch: campaign.branch, has_problem: false,
      notes, previous_dealing: experience,
      quality_rating: experience === "شراء" && text("quality") !== "لم أجرب" ? text("quality") : null,
      sales_contact: questions.some(({ key }) => key === "service") && text("service") !== "لم أجرب" ? text("service") : null,
      price_rating: questions.some(({ key }) => key === "price") && text("price") !== "لم أجرب" ? text("price") : null, interests: [],
    });
    if (error) return NextResponse.json({ success: false, error: "تعذر حفظ رأيك، حاول مرة أخرى" }, { status: 500 });
    return NextResponse.json({ success: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ success: false, error: "تعذر الاتصال بالخادم، حاول مرة أخرى" }, { status: 500 });
  }
}
