"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { getOpinionCampaign, OPINION_RATINGS } from "@/lib/customer-opinion";

function OpinionForm() {
  const campaign = getOpinionCampaign(useSearchParams().get("campaign") || "");
  const [answers, setAnswers] = useState({ overall: "", service: "", quality: "", price: "", comments: "", name: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/opinion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...answers, campaign: campaign?.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذر إرسال الاستبيان");
      setSent(true);
    } catch (error) { setError(error instanceof Error ? error.message : "تعذر إرسال الاستبيان"); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" className="survey-page min-h-screen p-4 sm:p-8 text-right">
    <section className="survey-card mx-auto max-w-xl rounded-3xl border p-6 sm:p-8 space-y-6">
      <header className="text-center space-y-3">
        <Image src="/carrara-elephant-logo.webp" alt="شركة قرارة" width={80} height={80} className="mx-auto rounded-full" />
        <h1 className="text-2xl font-black text-amber-400">رأيك في شركة قرارة</h1>
        <p className="text-sm leading-7 text-slate-300">رأيك يساعدنا نحسّن منتجاتنا وخدمتنا. اختار الإجابات اللي تعبّر عن تجربتك بكل صراحة.</p>
      </header>
      {!campaign ? <p role="alert">رابط الاستبيان غير مكتمل. افتح الرابط الذي وصلك من الشركة.</p> : sent ? <div role="status" className="rounded-2xl border border-emerald-600 p-6 text-center space-y-2"><h2 className="font-bold text-xl text-emerald-400">شكرًا على رأيك</h2><p>وصلنا تقييمك، ونقدّر وقتك وملاحظاتك.</p></div> : <form onSubmit={submit} className="space-y-5">
        {([
          ["overall", "كيف تقيّم تجربتك العامة مع قرارة؟"], ["service", "كيف تقيّم تعامل الموظفين وخدمتهم؟"],
          ["quality", "كيف تقيّم جودة المنتجات؟"], ["price", "كيف تقيّم الأسعار مقابل الجودة؟"],
        ] as const).map(([key, label]) => <label key={key} className="block text-sm font-bold space-y-2"><span>{label} *</span><select required aria-label={label} value={answers[key]} onChange={(e) => setAnswers({ ...answers, [key]: e.target.value })} className="dashboard-filter-input w-full"><option value="">اختر تقييمك</option>{OPINION_RATINGS.map((rating) => <option key={rating}>{rating}</option>)}{key !== "overall" && <option>لم أجرب</option>}</select></label>)}
        <label className="block text-sm font-bold space-y-2"><span>شن أهم حاجة تحب نحسّنوها؟ (اختياري)</span><textarea aria-label="ملاحظات التحسين" rows={3} maxLength={2000} value={answers.comments} onChange={(e) => setAnswers({ ...answers, comments: e.target.value })} className="dashboard-filter-input w-full" /></label>
        <div className="border-t border-slate-700 pt-4 space-y-3"><p className="text-xs text-slate-400">الاسم والهاتف اختياريان. اترك رقمك لو تحب فريقنا يتواصل معاك بخصوص ملاحظتك.</p>
          <label className="block text-sm">الاسم (اختياري)<input aria-label="الاسم اختياري" autoComplete="name" maxLength={255} value={answers.name} onChange={(e) => setAnswers({ ...answers, name: e.target.value })} className="dashboard-filter-input mt-1 w-full" /></label>
          <label className="block text-sm">رقم الهاتف (اختياري)<input aria-label="الهاتف اختياري" type="tel" autoComplete="tel" dir="ltr" value={answers.phone} onChange={(e) => setAnswers({ ...answers, phone: e.target.value })} className="dashboard-filter-input mt-1 w-full" /></label>
        </div>
        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-amber-500 p-3 font-bold text-slate-950 disabled:opacity-50">{busy ? "جارٍ الإرسال..." : "إرسال رأيي"}</button>
      </form>}
    </section>
  </main>;
}
export default function OpinionPage() {
  return <Suspense fallback={<p dir="rtl" className="p-8 text-center">جارٍ تحميل الاستبيان...</p>}><OpinionForm /></Suspense>;
}
