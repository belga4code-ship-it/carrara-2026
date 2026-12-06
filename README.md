This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## الكتالوج الإلكتروني

يفتح الكتالوج على `/catalog`، وتخدمه `public/catalog.html` مع صور مستقلة في `public/catalog-assets/`. تتوفر روابطه من الاستبيان العام واستبيان رأي العملاء في تبويب جديد. جميع اختيارات الخامات تُحفظ في متصفح الزائر فقط.

لتحديثه من النسخة المستقلة بعد مراجعتها، شغّل `python scripts/prepare_catalog_for_netlify.py`، ثم ابنِ التطبيق وانشره عبر مستودع الموقع المرتبط بـ Netlify. يتطلب التجهيز وجود الملف المحلي `output/electronic/Qararah_Digital_Catalog.html`؛ أما النشر فيستخدم ملفات `public` المجهزة ولا يحتاج ملفات المصدر المحلية.

## لوحة الإدارة

تتطلب لوحة الإحصائيات كلمة مرور محفوظة على الخادم في المتغير `ADMIN_PASSWORD`. تحفظ الإعدادات المحلية في `.env.local`، وهذا الملف مستثنى من Git ولا ترفعه إلى المستودع. عند النشر، أضف `ADMIN_PASSWORD` و`ADMIN_SESSION_SECRET` إلى متغيرات بيئة الاستضافة كقيم سرية. تنتهي جلسة الدخول بعد 8 ساعات، ويمكن إنهاؤها بزر تسجيل الخروج.

## تقييم الفروع

يمكن إنشاء QR لكل فرع بتمرير اسمه في `?branch=`، مثل `https://carrara-feedback2026.netlify.app/?branch=السبعة`. يظهر الفرع محدداً مبدئياً، ويمكن للزائر اختياره أو تغييره من القائمة: السبعة، السبعة VIP، عين زارا، وادي الربيع.

لا يحتاج تحديث الاستبيان إلى تغيير جدول الردود أو حذف السجلات القديمة. تظل تقييمات الجناح القديمة محفوظة، وتظهر ضمن مخطط تقييم التجربة، ويمكن تصدير السجلات المعروضة أو كل بيانات الفروع من لوحة الإدارة بصيغة CSV المتوافقة مع Excel.

## Learn More

## دعوات استبيان رأي العملاء

الرابط `/opinion?campaign=shobah` مخصص لزبائن محمد الشبه، و`/opinion?campaign=malek` لزبائن مالك قمر. يبدأ الاستبيان بنوع التجربة ويستخدم مقياس رضا متوازنًا من خمس درجات. يظهر تقييم الجودة للمشتري فقط، ولا تُطلب تقييمات ممن لم يتعامل بعد. يظهر سؤال السبب الرئيسي عند وجود تقييم سلبي، والتوضيح اختياري. الاسم اختياري، والهاتف مطلوب فقط عند اختيار الموافقة على متابعة الملاحظة؛ لا يُحفظ هاتف دون الموافقة.

للتجربة، أضف `&preview=1` إلى أي من الرابطين. تظهر رسالة توضح الوضع التجريبي، وتتحقق الواجهة والخادم من الإجابات دون حفظ أي سجل. يمكن فتح رابط التجربة من لوحة الإدارة. تحمل الردود الحقيقية الجديدة «نسخة استبيان الرأي: 2»، وتظهر تحت مصدر المجموعة كاستبيانات فعلية، بينما تبقى البيانات القديمة محفوظة بمقياسها الأصلي. أسباب عدم الرضا والموافقة على متابعة الملاحظة متاحة في الإحصائيات والتصدير.

تتيح لوحة الإدارة فتح رسالة دعوة جاهزة عبر واتساب وتصدير قائمة دعوات بدون تكرار الهاتف ضمن الفلاتر. تُستبعد الأرقام غير الصالحة والأرقام الموقوفة من الدعوات. الإرسال يدوي من حساب واتساب المفتوح؛ فتح الرابط لا يعني إرسال رسالة. يمكن فصل الردود وقاعدة العملاء بفلتر «نوع السجل». يستخدم مسار الحفظ مفتاح الخادم الخاص بعد التحقق من الحملة والحقول للسماح بردود دون هاتف؛ لا يظهر المفتاح في المتصفح.

## متابعة العملاء

من «السجل الكامل» ثم «عرض»، يمكن حفظ مسؤول المتابعة وتاريخ آخر تواصل ونتيجته واحتياج العميل والخطوة القادمة وموعدها. تدعم اللوحة فلاتر الحالة والمسؤول والمتابعات المستحقة وفق تاريخ طرابلس، وتضيف حقول المتابعة إلى تصدير CSV. حالة «طلب وقف التواصل» توقف رابط واتساب للسجل بعد حفظها؛ لا ترسل المنظومة رسائل تلقائية.

تُحفظ المتابعة في سطر JSON مخصص داخل `notes` مع الحفاظ على مصدر السجل وأسماء المشاريع وملاحظاته الأصلية. يتطلب الحفظ جلسة إدارة صالحة، ويرفض التعديل عند تغير ملاحظات السجل بعد تحميله لتجنب استبدال تحديث مستخدم آخر.

## مصدر قاعدة عملاء السبعة VIP

تدعم لوحة الإدارة فلتر «مصدر البيانات». تُعرف سجلات قاعدة العملاء بواسطة سطر مستقل في `notes` بالنص `مصدر البيانات: فرع السبعة - تبع موظف محمد الشبه`، مع `branch` بقيمة `السبعة`. تعرض هذه السجلات بنوع «قاعدة عملاء»، وتُستبعد من عدد الاستبيانات ونسبتها ومؤشرات تقييم الرضا. تظل محسوبة في إجمالي السجلات وتوزيع الصفات والفروع، ويظهر مصدرها في التصدير والتفاصيل وتقرير الطباعة.

ملف الاستيراد المُجهز يحتوي 226 رقم هاتف مختلفًا، مع الأسماء والمشاريع والتصنيفات المرتبطة بكل رقم؛ استُبعدت السجلات الـ488 التي لا تحتوي هاتفًا. يجب نشر تحديث اللوحة قبل استيراد هذه السجلات إلى جدول الردود، حتى لا تحسبها النسخة القديمة استبيانات مكتملة. لا تُعبأ حقول التقييم أو الشكوى بقيم مفترضة.

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
