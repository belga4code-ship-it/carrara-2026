"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { getOpinionCampaign, OPINION_RATINGS, OPINION_EXPERIENCES, OPINION_REASONS, opinionQuestions, hasNegativeOpinion } from "@/lib/customer-opinion";

function OpinionForm() {
  const params = useSearchParams();
  const campaign = getOpinionCampaign(params.get("campaign") || "");
  const preview = params.get("preview") === "1";
  const [answers, setAnswers] = useState({ experience: "", overall: "", service: "", quality: "", price: "", reason: "", reasonDetails: "", comments: "", name: "", followUpConsent: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const questions = opinionQuestions(answers.experience);
  const negative = hasNegativeOpinion(answers.experience, answers);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/opinion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...answers, campaign: campaign?.id, preview }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر إرسال الاستبيان");
      setSent(true);
    } catch (error) { setError(error instanceof Error ? error.message : "تعذر إرسال الاستبيان"); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" className="survey-page min-h-screen p-4 sm:p-8 text-right">
    <section className="survey-card mx-auto max-w-xl rounded-3xl border p-6 sm:p-8 space-y-6">
      <header className="text-center space-y-3">
        <Image src="/carrara-elephant-logo.webp" alt="شركة قرارة" width={80} height={80} priority className="mx-auto rounded-full" />
        <h1 className="text-2xl font-black text-amber-400">رأيك في شركة قرارة</h1>
        <p className="text-sm leading-7 text-slate-300">رأيك يساعدنا نحسّن منتجاتنا وخدمتنا. اختار الإجابات اللي تعبّر عن تجربتك بكل صراحة.</p>
      </header>
      {preview && <p role="note" className="rounded-xl border border-amber-500 bg-amber-500/10 p-3 text-sm font-bold">وضع تجريبي: الإجابات لن تُحفظ ولن تدخل في الإحصائيات.</p>}
      {!campaign ? <p role="alert">رابط الاستبيان غير مكتمل. افتح الرابط الذي وصلك من الشركة.</p> : sent ? <div role="status" className="rounded-2xl border border-emerald-600 p-6 text-center space-y-2"><h2 className="font-bold text-xl text-emerald-400">{preview ? "اكتملت التجربة" : "شكرًا على رأيك"}</h2><p>{preview ? "الاستبيان يعمل، ولم نحفظ الإجابات في الإحصائيات." : "وصلنا تقييمك، ونقدّر وقتك وملاحظاتك."}</p></div> : <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-bold space-y-2"><span>آخر تعامل ليك مع قرارة كان شن؟ *</span><select required aria-label="نوع التجربة" value={answers.experience} onChange={(e) => setAnswers({ ...answers, experience: e.target.value, overall: "", service: "", quality: "", price: "", reason: "", reasonDetails: "" })} className="dashboard-filter-input w-full"><option value="">اختر نوع تجربتك</option>{OPINION_EXPERIENCES.map((value) => <option key={value}>{value}</option>)}</select></label>
        {answers.experience === "ما تعاملتش بعد" && <p className="text-sm text-slate-400">نرحّب بملاحظاتك وتوقعاتك، وما نطلبوش منك تقييم تجربة ما جرّبتهاش.</p>}
        {questions.map(({ key, label, allowNotTried }) => <label key={key} className="block text-sm font-bold space-y-2"><span>{label} *</span><select required aria-label={label} value={answers[key]} onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })} className="dashboard-filter-input w-full"><option value="">اختر تقييمك</option>{OPINION_RATINGS.map((rating) => <option key={rating}>{rating}</option>)}{allowNotTried && <option>لم أجرب</option>}</select></label>)}
        {negative && <section className="rounded-xl border border-amber-700/40 p-4 space-y-3"><label className="block text-sm font-bold space-y-2"><span>شن السبب الرئيسي لعدم رضاك؟ *</span><select required aria-label="سبب عدم الرضا" value={answers.reason} onChange={(e) => setAnswers({ ...answers, reason: e.target.value })} className="dashboard-filter-input w-full"><option value="">اختر السبب الرئيسي</option>{OPINION_REASONS.map((reason) => <option key={reason}>{reason}</option>)}</select></label><label className="block text-sm space-y-2"><span>لو تحب وضّح أكثر (اختياري)</span><textarea aria-label="توضيح سبب عدم الرضا" rows={2} maxLength={1000} value={answers.reasonDetails} onChange={(e) => setAnswers({ ...answers, reasonDetails: e.target.value })} className="dashboard-filter-input w-full" /></label></section>}
        <label className="block text-sm font-bold space-y-2"><span>شن أهم حاجة تحب نحسّنوها؟ (اختياري)</span><textarea aria-label="ملاحظات التحسين" rows={3} maxLength={2000} value={answers.comments} onChange={(e) => setAnswers({ ...answers, comments: e.target.value })} className="dashboard-filter-input w-full" /></label>
        <div className="border-t border-slate-700 pt-4 space-y-3">
          <label className="block text-sm">الاسم (اختياري)<input aria-label="الاسم اختياري" autoComplete="name" maxLength={255} value={answers.name} onChange={(e) => setAnswers({ ...answers, name: e.target.value })} className="dashboard-filter-input mt-1 w-full" /></label>
          <label className="block text-sm font-bold space-y-2"><span>تحب مسؤول من قرارة يتواصل معاك بخصوص ملاحظتك؟ *</span><select required aria-label="الموافقة على التواصل" value={answers.followUpConsent} onChange={(e) => setAnswers({ ...answers, followUpConsent: e.target.value, phone: "" })} className="dashboard-filter-input w-full"><option value="">اختر إجابتك</option><option value="yes">نعم، نرغب في التواصل</option><option value="no">لا، شكرًا</option></select></label>
          {answers.followUpConsent === "yes" && <label className="block text-sm">رقم الهاتف للتواصل بشأن ملاحظتك *<input required aria-label="رقم الهاتف للتواصل" type="tel" autoComplete="tel" dir="ltr" placeholder="09XXXXXXXX أو +2189XXXXXXXX" value={answers.phone} onChange={(e) => setAnswers({ ...answers, phone: e.target.value })} className="dashboard-filter-input mt-1 w-full" /></label>}
          <p className="text-xs text-slate-400">اختيار «لا» ما يمنعش مشاركتك. الموافقة خاصة بمتابعة ملاحظتك.</p>
        </div>
        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-amber-500 p-3 font-bold text-slate-950 disabled:opacity-50">{busy ? "جارٍ الإرسال..." : preview ? "تجربة الإرسال بدون حفظ" : "إرسال رأيي"}</button>
      </form>}
    </section>
  </main>;
}
export default function OpinionPage() {
  return <Suspense fallback={<p dir="rtl" className="p-8 text-center">جارٍ تحميل الاستبيان...</p>}><OpinionForm /></Suspense>;
}
