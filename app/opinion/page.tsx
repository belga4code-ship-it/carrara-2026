"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { getOpinionCampaign, OPINION_RATINGS, OPINION_EXPERIENCES, OPINION_REASONS, opinionQuestions, hasNegativeOpinion } from "@/lib/customer-opinion";

function ChoiceGroup({ name, label, value, options, onChange }: {
  name: string; label: string; value: string;
  options: readonly (string | { value: string; label: string })[];
  onChange: (value: string) => void;
}) {
  return <fieldset className="space-y-3">
    <legend className="mb-2 text-sm font-bold leading-7">{label} <span className="text-red-600">*</span></legend>
    <div className="grid grid-cols-2 gap-2">
      {options.map((option) => {
        const choice = typeof option === "string" ? { value: option, label: option } : option;
        const selected = choice.value === value;
        return <label key={choice.value} className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold leading-6 transition focus-within:ring-2 focus-within:ring-yellow-500/50 ${selected ? "border-yellow-500 bg-yellow-950/40 text-yellow-100" : "border-slate-700 text-slate-200 hover:bg-slate-800/70"}`}>
          <input type="radio" required name={name} value={choice.value} checked={selected} onChange={() => onChange(choice.value)} className="h-4 w-4 shrink-0 accent-yellow-600" />
          <span>{choice.label}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}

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
        <a href="/catalog" target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-amber-300 underline underline-offset-4 hover:text-amber-200">تصفّح كتالوج قرارة ↗</a>
      </header>
      {preview && <p role="note" className="rounded-xl border border-amber-500 bg-amber-500/10 p-3 text-sm font-bold">وضع تجريبي: الإجابات لن تُحفظ ولن تدخل في الإحصائيات.</p>}
      {!campaign ? <p role="alert">رابط الاستبيان غير مكتمل. افتح الرابط الذي وصلك من الشركة.</p> : sent ? <div role="status" className="rounded-2xl border border-emerald-600 p-6 text-center space-y-2"><h2 className="font-bold text-xl text-emerald-400">{preview ? "اكتملت التجربة" : "شكرًا على رأيك"}</h2><p>{preview ? "الاستبيان يعمل، ولم نحفظ الإجابات في الإحصائيات." : "وصلنا تقييمك، ونقدّر وقتك وملاحظاتك."}</p></div> : <form onSubmit={submit} className="space-y-5">
        <ChoiceGroup name="experience" label="آخر تعامل ليك مع قرارة كان شن؟" value={answers.experience} options={OPINION_EXPERIENCES} onChange={(value) => setAnswers((current) => ({ ...current, experience: value, overall: "", service: "", quality: "", price: "", reason: "", reasonDetails: "" }))} />
        {answers.experience === "ما تعاملتش بعد" && <p className="text-sm text-slate-400">نرحّب بملاحظاتك وتوقعاتك، وما نطلبوش منك تقييم تجربة ما جرّبتهاش.</p>}
        {questions.map(({ key, label, allowNotTried }) => <ChoiceGroup key={key} name={key} label={label} value={answers[key]} options={allowNotTried ? [...OPINION_RATINGS, "لم أجرب"] : OPINION_RATINGS} onChange={(value) => setAnswers((current) => ({ ...current, [key]: value }))} />)}
        {negative && <section className="rounded-xl border border-amber-700/40 p-4 space-y-3"><ChoiceGroup name="reason" label="شن السبب الرئيسي لعدم رضاك؟" value={answers.reason} options={OPINION_REASONS} onChange={(value) => setAnswers((current) => ({ ...current, reason: value }))} /><label className="block text-sm space-y-2"><span>لو تحب وضّح أكثر (اختياري)</span><textarea aria-label="توضيح سبب عدم الرضا" rows={2} maxLength={1000} value={answers.reasonDetails} onChange={(e) => setAnswers({ ...answers, reasonDetails: e.target.value })} className="dashboard-filter-input w-full" /></label></section>}
        <label className="block text-sm font-bold space-y-2"><span>شن أهم حاجة تحب نحسّنوها؟ (اختياري)</span><textarea aria-label="ملاحظات التحسين" rows={3} maxLength={2000} value={answers.comments} onChange={(e) => setAnswers({ ...answers, comments: e.target.value })} className="dashboard-filter-input w-full" /></label>
        <div className="border-t border-slate-700 pt-4 space-y-3">
          <label className="block text-sm">الاسم (اختياري)<input aria-label="الاسم اختياري" autoComplete="name" maxLength={255} value={answers.name} onChange={(e) => setAnswers({ ...answers, name: e.target.value })} className="dashboard-filter-input mt-1 w-full" /></label>
          <ChoiceGroup name="followUpConsent" label="تحب مسؤول من قرارة يتواصل معاك بخصوص ملاحظتك؟" value={answers.followUpConsent} options={[{ value: "yes", label: "نعم، نرغب في التواصل" }, { value: "no", label: "لا، شكرًا" }]} onChange={(value) => setAnswers((current) => ({ ...current, followUpConsent: value, phone: "" }))} />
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
