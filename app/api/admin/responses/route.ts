import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "@/lib/admin-auth";
import { CUSTOMER_SOURCES, VIP_CUSTOMER_SOURCE } from "@/lib/response-source";
import { isFollowUp, saveFollowUp } from "@/lib/follow-up";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const supabaseStorageAdmin =
  supabaseUrl && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
    ? createClient(supabaseUrl, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!)
    : null;
const REFERENCE_BUCKET = "survey-reference-images";

export async function GET(request: NextRequest) {
  if (!verifyAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json(
      { success: false, error: "يلزم تسجيل الدخول لعرض البيانات" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "تعذر عرض الإحصاءات: أضف SUPABASE_SECRET_KEY إلى متغيرات الخادم ثم أعد النشر." },
        { status: 503 }
      );
    }

    const pageSize = 1000;
    const allResponses: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from("survey_responses")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (error) {
        const message = /invalid api key/i.test(error.message)
          ? "مفتاح Supabase الخاص بلوحة الإدارة غير صالح. حدّث SUPABASE_SECRET_KEY أو SUPABASE_SERVICE_ROLE_KEY من إعدادات المشروع الصحيح."
          : error.message;
        return NextResponse.json({ success: false, error: message }, { status: 500 });
      }

      const page = data ?? [];
      allResponses.push(...page);
      if (page.length < pageSize) break;
    }

    const dataWithAttachments: Record<string, unknown>[] = [];
    for (let offset = 0; offset < allResponses.length; offset += 50) {
      const batch = allResponses.slice(offset, offset + 50);
      const batchWithAttachments = await Promise.all(batch.map(async (item) => {
        const match = typeof item.notes === "string"
          ? item.notes.match(/صورة مرجعية مرفقة: ([a-f0-9-]+\.(?:jpg|png|webp))/i)
          : null;
        if (!match || !supabaseStorageAdmin) return { ...item, attachment_url: null };
        const { data: signed, error: signedUrlError } = await supabaseStorageAdmin.storage
          .from(REFERENCE_BUCKET)
          .createSignedUrl(match[1], 60 * 10);
        return { ...item, attachment_url: signedUrlError ? null : signed.signedUrl };
      }));
      dataWithAttachments.push(...batchWithAttachments);
    }

    return NextResponse.json(
      { success: true, data: dataWithAttachments, customer_source: VIP_CUSTOMER_SOURCE, customer_sources: CUSTOMER_SOURCES },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Server Error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" };
  if (!verifyAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ success: false, error: "يلزم تسجيل الدخول لحفظ المتابعة" }, { status: 401, headers });
  }
  if (!supabase) return NextResponse.json({ success: false, error: "الاتصال بقاعدة البيانات غير متاح" }, { status: 503, headers });
  try {
    const body = await request.json();
    if (!/^[1-9]\d*$/.test(String(body.id)) || !isFollowUp(body.follow_up) || !(body.expected_notes === null || typeof body.expected_notes === "string")) {
      return NextResponse.json({ success: false, error: "راجع حقول المتابعة والتواريخ؛ موعد المتابعة لا يسبق آخر تواصل" }, { status: 400, headers });
    }
    const { data: existing, error: readError } = await supabase.from("survey_responses").select("notes").eq("id", body.id).maybeSingle();
    if (readError) throw readError;
    if (!existing) return NextResponse.json({ success: false, error: "السجل غير موجود" }, { status: 404, headers });
    if (existing.notes !== body.expected_notes) return NextResponse.json({ success: false, error: "تم تحديث السجل من مستخدم آخر. حدّث البيانات وأعد المحاولة." }, { status: 409, headers });
    const followUp = {
      owner: body.follow_up.owner.trim(), lastContact: body.follow_up.lastContact,
      status: body.follow_up.status, needs: body.follow_up.needs.trim(),
      nextAction: body.follow_up.nextAction.trim(), nextDate: body.follow_up.nextDate,
    };
    let update = supabase.from("survey_responses").update({ notes: saveFollowUp(existing.notes, followUp) }).eq("id", body.id);
    update = existing.notes === null ? update.is("notes", null) : update.eq("notes", existing.notes);
    const { data, error } = await update.select("id,notes").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ success: false, error: "تغير السجل أثناء الحفظ. حدّث البيانات وأعد المحاولة." }, { status: 409, headers });
    return NextResponse.json({ success: true, data }, { headers });
  } catch {
    return NextResponse.json({ success: false, error: "تعذر حفظ المتابعة. حاول مجددًا." }, { status: 500, headers });
  }
}
