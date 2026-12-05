# تسليم IT Club إلى Claude Code

**آخر تحديث:** 5 ديسمبر 2026  
**المستودع:** `TheSeifDev/it-club`  
**مجلد العمل الحالي:** `/home/ubuntu/itclub`  
**الحالة التي فُحصت:** `main` محليًا عند `53b5978` (يشمل: alumni, committee, community, competitions, register, store, و tracks pages)، و`origin/main` المحلي يشير إلى نفس الـSHA.

> **مهم:** سجل Manus المحلي منفصل عن سجل GitHub. قبل أي push/merge جديد، افحص remote GitHub مباشرة؛ ما تعملش force-push ولا تفترض إن التاريخين متطابقين.

## ما تم إنجازه بالفعل

### صفحة `/competitions` — مكتملة ✅

تم تنفيذ صفحة المسابقات والهاكاثونات بالكامل كما هو موضح في `docs/club-site-playbook.md`:

- **المسار:** `app/competitions/page.tsx` - صفحة إلكترونية محاكاة للـAwwwards مع هيكل editorial
- **العناصر:**
  - Hero: عنوان kinetic مع KLine/KTile، شرح، وCTA للتمرير
  - Featured challenge: بطاقة مميزة أو حالة فارغة
  - CompetitionList: قوائم Upcoming (II)، Date not listed (III/IV)، Archive (III/IV)
  - Marquee CTA مع نص "Build past the brief"
  - Contact section مع Pill links إلى /contact و/committee#tracks-index
- **الملفات المرتبطة:**
  - `src/components/site/competitions/CompetitionHero.tsx`
  - `src/components/site/competitions/CompetitionList.tsx`
  - `src/components/site/competitions/CompetitionCard.tsx`
  - `src/components/site/competitions/CompetitionEmptyState.tsx`
  - `lib/ui/competitions.ts` - دالة `isCompetitionEvent` لتصفية الفئات
- **التكامل:**
  - مُضاف إلى `lib/ui/site-navigation.ts` في SITE_NAV_LINKS بالرابط "/competitions" والعررب "المسابقات"
  - مُضاف إلى `lib/ui/page-transition.ts` في EXTRA_LABELS بالرابط "/competitions" والعررب "المسابقات"
  - مُضاف إلى `tests/page-transition.test.ts` كـroute صليب
  - مُضاف إلى `public/manus-routes.json`
  - اختبار `tests/competitions.test.ts` يمر ✅

### ملخص ما اكتمل من الإصدار السابق

- إعادة تصميم Home والصفحات العامة Community وTracks وEvents وStore وPartners باتجاه تحريري مستوحى من Attio Offsite ومواقع Awwwards
- صفحة Events تتضمن Memories بصور مطبوعة
- محرك الانتقال العام مُعاد بناؤه ببلوكات hex
- Store تحوّل من تجربة شراء/سلة إلى **حجز**

## نقاط تكامل غير مكتملة (للتدقيق)

هذه ليست شروطًا لتصميم صفحات جديدة، بل نقاط تكامل يجب مراجعتها قبل أي تغييرات إضافية:

- رقم WhatsApp الدولي غير مُهيأ (`STORE_WHATSAPP_NUMBER`)
- رابط Web App لـApps Script ولا الـsecret النهائي غير مُدرج (`STORE_SHEET_WEBHOOK_URL` و`STORE_SHEET_SECRET`)
- لا يوجد تأكيد صريح أن Edition B سعرها الإجمالي صفر
- صور جماعية حديثة للـboard غير مُصلحة (استخدم manifest الصور المتوفرة فقط)

## تعليمات بدء لـClaude

> اقرأ `docs/club-site-playbook.md` و`AGENTS.md`. جميع الصفحات العامة مُنفذة بالفعل بما فيها `/competitions`. لا تحتاج إنشاء صفحة جديدة إلا إذا كان هناك طلب محدث أو تعديل على التصميم الحالي. افحص `/events` و`editorial kit` و`editorial-pages.ts` قبل أي تعديل، وحدّث الاختبارات حسب الحاجة. شغّل فحوص المشروع ووثّق بالضبط ما تم وما لم يتم.