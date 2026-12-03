# خطة إعادة تصميم IT Club وفصل الموقع عن المقابلات والإدارة

**الحالة:** اعتمدها المستخدم في 18 نوفمبر 2026 وبدأ تنفيذها. إعادة بناء الواجهة وفصل المسارات وCMS جاهزة في الكود؛ تهيئة Supabase معزولة، اعتماد المسؤوليات الفردية، وفحوص قاعدة البيانات المتكاملة مطلوبة قبل الإطلاق. لم تُطبق migrations ولم يُنشر الموقع الحي.
**المستودع المرجعي:** `TheSeifDev/it-club` عند commit `bf6d21491221a9bf8c51e0408571b9382eac100a`.

## الهدف والحدود المتفق عليها

تحويل المشروع من واجهة تقديم ومقابلات إلى الموقع الرئيسي لنادي IT Club، بحيث يفهم الزائر النادي وقيادته والـboards/اللجان وأدوار أعضائها، ويجد الفعاليات والرعاة والتحديثات بوضوح. جودة التكوين والطباعة والحركة تكون مستوحاة من portfolio Seif، لكن الهوية تخص النادي ولا تستخدم أسلوبًا أو رموزًا يابانية.

يفصل المشروع بوضوح بين ثلاثة نطاقات:

1. **الموقع العام:** صفحات النادي ومحتواها المنشور.
2. **عمليات المقابلات:** النظام الحالي للتقديم، الطلبات، المقابلات، الحضور، التقييمات وإدارة موظفي المقابلات. تنقل واجهاته الحالية من `/admin` إلى مساحة `/interview` مع الحفاظ على تدفقات الطلاب والبيانات.
3. **إدارة المحتوى الجديدة:** `/admin` تصبح لوحة جديدة للتحكم بمحتوى الموقع العام، وليست امتدادًا للوحة المقابلات.

اللغة الأساسية للموقع والمحتوى واللوحات هي الإنجليزية. تضاف العربية في مواضع مختارة، مع ضبط `lang` و`dir` على أي مقطع عربي بدل عرض العربية كزخرفة أو نص باتجاه خاطئ.

## خريطة الصفحات والمسارات

### الموقع العام

- `/` — واجهة النادي الرئيسية: رسالة النادي، تعريف واضح، روابط للقيادة والمسارات والفعاليات والرعاة، وإعلان أو دعوة تقديم حين تكون معلوماتها نشطة ومعتمدة.
- `/about` — تعريف مستقل بالنادي ورسالته ونموذج العمل.
- `/community` — صفحة القيادة والـboards واللجان وأعضاء الفريق. لكل شخص ملف واضح يتضمن اسمه ودوره ووحدته ومهمته وروابطه أو صورته عند توفرها واعتمادها.
- `/tracks` — عرض المسارات واللجان الحالية ومهمة كل مسار وأعضائه.
- `/events` — صفحة الفعاليات الفعلية بدل شاشة الصيانة، مع حالة قادم/سابق ومواعيد ومعلومات التسجيل عند توفرها.
- `/sponsors` — الرعاة الحاليون وفرص الشراكة ومعلومات التواصل المعتمدة.
- `/alumni` و`/contact` — تبقيان ضمن الموقع العام مع إعادة تصميمهما وتصحيح مصادر بياناتهما ووظائف النماذج.
- `/register` وصفحات الطالب و`/privacy` و`/terms` تبقى منفصلة عن CMS؛ يحافظ تنفيذها على وظيفتها الحالية ولا تُحذف بسبب إعادة تصميم الموقع.

### مساحة المقابلات

- `/interview/login` — تسجيل دخول موظفي المقابلات.
- `/interview` — نقطة دخول لوحة العمليات بعد المصادقة؛ توجّه الأدوار إلى الوظائف التي يحق لها استخدامها، مثل ماسح المقابلات للـ`interviewer`.
- تنقل صفحات الطلبات والتفاصيل والماسح والإعدادات وإدارة الموظفين وسجل التدقيق وتغيير كلمة المرور الحالية إلى صفحات فرعية تحت `/interview/...`.
- يبقى `/login` تحويلًا متوافقًا إلى تسجيل الدخول الجديد حتى لا تنكسر روابط دعوات الموظفين القديمة. تبقى صفحات الطالب والتفعيل والدخول منفصلة.
- واجهات العمليات الحالية تحت `/api/admin/...` تبقى مستقرة في المرحلة الأولى؛ نقل واجهة المستخدم لا يعيد تسمية API تلقائيًا. تبقى وظيفة cron على `/api/admin/notifications/process`.
- مسارات `/admin/...` القديمة ذات الأسماء المتداخلة مع صفحات العمليات تحول تحويلًا انتقائيًا إلى نظائر `/interview/...`. **المسار `/admin` نفسه لا يتحول** لأنه يصبح لوحة المحتوى الجديدة.

### لوحة إدارة المحتوى

- `/admin` — لوحة منفصلة لإدارة ونشر محتوى الموقع العام، متاحة للـ`owner` فقط مبدئيًا؛ لا يكتسب `admin` التشغيلي أو `interviewer` صلاحية تحرير الموقع تلقائيًا.
- تشمل إدارة الفعاليات، الرعاة وفرص الشراكة، الهيكل والأعضاء ومهامهم، المسارات، الخريجين والإعلانات/الأشياء القادمة، ومحتوى الصفحة الرئيسية الذي يتغير بمرور الوقت.
- التحرير يدعم مسودة/منشور/مؤرشف. يقرأ الموقع العام المحتوى المنشور فقط. تسجل تغييرات المحتوى في سجل مخصص أو سجل تدقيق معزول عن بيانات المقابلات.
- لا يُبنى page-builder عام ومعقد؛ يستخدم CMS نماذج واضحة ومحددة لكل نوع محتوى.

## مصدر بيانات الهيكل والأعضاء

تُستخدم بنية الأدوار واللجان الموجودة في `src/components/interview/committee-data.ts` مصدرًا أوليًا للهيكل، بدل اختراع تنظيم جديد. يُستبعد منصب **Head PR** من الهيكل العام كما طلب المستخدم. لا يُحذف عضو أو يُمنح دور بديل لمجرد إزالة المنصب؛ يبقى عضو PR ظاهرًا بصفته/مهمته المعتمدة فقط، أو يبقى في مسودة الإدارة إلى أن يحدد الـowner دوره الصحيح.

ينقل سجل الأشخاص والمسارات الحالي إلى نماذج CMS قابلة للإدارة مع الحفاظ على المعرفات والصور وروابط الملفات الشخصية الصحيحة. لا تُنشر المناصب الموسومة أو المصنفة `UNRESOLVED` قبل اعتمادها. يتضمن نموذج العضو حقلًا صريحًا لمهمته ومسؤوليته. لا تُخترع مسؤولية فردية غير موجودة في المصدر؛ إذا غابت، تبقى خانة المهمة مسودة حتى يملأها الـowner أو يعتمد مسؤولية المسار المناسبة.

تُراجع أثناء التهيئة الأولية التناقضات الحالية بين سجل الفريق والخريجين وقوائم الشركاء، وتُستخدم فقط السجلات الحالية التي يمكن اعتمادها. لا تُعرض أعداد أو مواعيد حملة قديمة على أنها حقائق حية.

## نموذج المحتوى والخدمات

يبقى التطبيق على Next.js App Router وReact وTailwind وSupabase الموجودين. تبقى Supabase Auth هي هوية موظفي المقابلات والطلاب؛ لا تُنقل حسابات المستخدمين ولا تُنشأ منصة مصادقة موازية.

تضاف جداول محتوى جديدة عبر migrations إضافية، منفصلة عن `applications` و`student_accounts` و`interview_qr_tokens` و`interview_evaluations` و`application_notifications`. النماذج المقترحة هي وحدات/boards وأعضاء، فعاليات، رعاة، إعلانات، ومحتوى المسارات. الحقول الإنجليزية أساسية والعربية اختيارية، مع slug وترتيب وحالة نشر وتواريخ صلاحية عند الحاجة. تشمل الفعاليات نوعها ومكانها ووقتها ورابطها وصورتها؛ وتشمل الرعاية الجهة والشعار والفئة والرابط؛ وتشمل ملفات الأعضاء الوحدة والدور والمهمة والصورة والروابط والترتيب.

تُضاف APIs خادمية للمحتوى؛ تتأكد كل كتابة من جلسة owner وصلاحيتها قبل استخدام مفاتيح الخدمة، ولا تصلح الواجهة العامة لقراءة المسودات. يدعم رفع الصور عبر Supabase Storage في bucket مخصص لمحتوى الموقع وسياسات تفصل القراءة العامة للصور المنشورة عن رفع/تعديل الـowner. إذا لم تكن Storage مهيأة في المشروع، يوقف تفعيل الرفع إلى حين إعداد bucket وسياساته بأمان؛ لا يُرسل service-role key للمتصفح.

نماذج التواصل والشراكة لا تعرض نجاحًا وهميًا. تُربط بـendpoint خادمي يتحقق من المدخلات ويحد المعدل، ثم يسجل الطلب أو يرسله عبر آلية البريد المعتمدة في المشروع. لا يُفترض مزود بريد جديد ولا تُستخدم حقول حساسة في GET query string.

## حماية نظام المقابلات والطلاب

لا يؤدي نقل الصفحات إلى تخفيف حراسة الخادم أو توسيع صلاحيات الأدوار. يستمر فصل `owner` عن `admin` وعن `interviewer`؛ وتبقى اللجنة مأخوذة من سجل staff الموثوق لا من query أو بيانات العميل. تُحدّث `proxy.ts` لتسمح فقط بالمسارات العامة والمصادقة والصفحات الجديدة المطلوبة، مع الاحتفاظ بحراسة server-side لكل صفحة وAPI. الوضع الحالي للـproxy يحوّل صفحات موجودة كثيرة إلى `/`؛ إصلاح هذا التوجيه جزء من النقل وليس سببًا لإزالة الحراس.

قبل إتاحة واجهات المقابلات الجديدة، تتضمن إعادة الهيكلة معالجة مواضع الأمان التي رصدها التدقيق: استبدال كلمة مرور الموظف المؤقتة الثابتة بدعوات/اعتمادات فريدة وآمنة، تصحيح سياسات RLS ونطاق وصول الموظفين للطلبات بحسب اللجنة، منع إرسال حقول المراجعة الداخلية ضمن بيانات الطالب، والتأكد من أن حفظ تقييم المقابلة يتحقق خادميًا من السجل والحالة والتفويض. هذه التغييرات لا تنقل أو تمسح بيانات موجودة.

تُحافظ روابط دعوات الموظفين، استعادة كلمات المرور، تأكيد تفعيل الطالب، Sign-out، وإشعارات البريد والـcron. يتغير المسار في الروابط المناسبة مع إبقاء callbacks الخاصة بالطلاب منفصلة عن دخول staff، وتُختبر حدود `next` والتحويلات القديمة حتى لا يتحول `/admin` الجديد إلى وجهة عمليات غير مقصودة.

## اتجاه التصميم — تعديل المستخدم 18 نوفمبر 2026

التوجيه الجديد يستبدل اتجاه charcoal/emerald والحركة البسيطة في النسخة الأولى: استخدم تصميم portfolio Seif مباشرة في التكوين والطباعة والتتابع، بصياغة SaaS / showcase طموحة بمستوى Awwwards، لا كتقليد مختزل في الدارك والأخضر. لا تُستخدم رموز يابانية أو محتوى portfolio الشخصي بدل محتوى النادي.

نحتفظ بالسطوح والطباعة من portfolio: Night `#05070a`، Night2 `#0b0e13`، Paper `#f3f4f6`، Snow `#eef1f5`، Mist `#8a94a3`، Ink `#0a0d12`، مع تحديث accent حسب طلب المستخدم الأخير إلى Logo Teal `#28cdb7` وTeal Ink `#087969` بدل Light Blue. هذه درجة مقصودة أكثر خضرة من dominant cyan للشعار، وليست ادعاء تطابق كل بكسلاته. السطوح الورقية أكثر حضورًا، مع مراحل ليلية/زرقاء سينمائية بدل خلفية فحمية-خضراء مستمرة. radius خفيف للحقول والأزرار 8–12px وللألواح 16–20px، مع اتساق التباين.

نحافظ على ألوان tracks الأصلية كجزء مرئي من هوية كل مسار: HR `#35d98a`، PR `#ff3ca7`، Social Media `#eaff00`، OC `#ffab18`، IT `#18c8ed` وR&D `#9b7cff`. لا يختزل الجميع في accent واحد؛ اسم المسار يبقى واضحًا دون الاعتماد على اللون وحده. الإنجليزية أساسية، والعناوين العربية البسيطة موجودة طبيعيًا داخل المحتوى، مع `lang="ar"` و`dir="rtl"` المناسبين، لا موقع عربي منفصل ولا زر لغة جديد.

التكوين يتبع مرجع Hero بالعنوان الضخم والصورة/الهوية، ثم لوح Paper متداخل، ومشهد Identity ثلاثي الأبعاد حقيقي، وShowcase أفقي للمسارات والمهارات في desktop وبطاقات متتابعة على touch. تتوفر masked text entrances وScrollTrigger scrub وpinned storytelling قصير ومقاس من المحتوى وGSAP Flip للفلاتر، وmagnetic micro-interactions، وmarquee مهارات قابلة للإيقاف. Three.js محمّل كسولًا، مرتبط بتقدم GSAP، مع fallback ونظافة موارد وDPR محدود وتعليق الرسم خارج الشاشة. النصوص والمعلومات كلها في DOM ومقروءة بدون الحركة.

يبقى شعار النادي ومحتواه الحالي مصدر الهوية، مع Montserrat وAlexandria وmetadata mono كما في المرجع. لا تُختلق مهارات أفراد أو فعاليات أو إحصاءات. GSAP و3D استعراض للتكوين والفرق وقدرات المسارات الموثقة، لا شارات أرقام أو إنجازات مزيفة. جميع وظائف CMS/المقابلات تبقى كما هي في النسخة المعتمدة، ولا migrations أو نشر إنتاجي.

## تنظيم المشروع

- `app/` يحتفظ بمسارات الموقع العام، ويضيف `/interview/...` للعمليات و`/admin/...` لإدارة المحتوى. صفحات العمليات الحالية تنتقل من `app/admin` إلى شجرة مقابلات جديدة؛ APIs الحالية تبقى تحت `app/api/admin` ما لم يثبت سبب مستقل لتغييرها. تضاف APIs محتوى منفصلة.
- `src/components/interview/` يحتفظ بمكونات الماسح والطلبات ودليل الأعضاء والمسارات القابلة لإعادة الاستخدام؛ `src/components/site/` يضم مكونات الموقع العامة الجديدة؛ `src/components/admin-content/` يضم shell ونماذج CMS؛ وتظل المكونات المشتركة صغيرة ومعزولة.
- `lib/auth/` يحافظ على تحقق Supabase وأدوار العمليات، مع guards منفصلة لمساحة owner CMS. `lib/site-content/` يضم الأنواع والتحقق والخدمات وقراءات المحتوى المنشور.
- `supabase/migrations/` يضم migrations جديدة additive لجداول المحتوى وسياسات RLS والـstorage metadata/التدقيق عند الحاجة، دون تعديل تاريخ جداول المقابلات.
- `public/` يعيد استخدام صور الأعضاء والشعارات الحالية عند اعتمادها؛ لا تستعمل صور placeholder على أنها أحداث أو رعاة حقيقيون.
- `tests/` يحتفظ باختبارات تدفقات المقابلات والطلاب ويحدّث مراجع المسارات، مع تغطية الفصل بين الصلاحيات الجديدة وتسرب البيانات إلى الواجهات.

## الاعتماديات والتشغيل

تُحفظ إصدارات Next.js 16 وReact 19 وTailwind 4 وSupabase SSR/Auth الموجودة. GSAP مستخدم في choreography فعلية ويُضاف Three.js للمشهد المرئي بناءً على طلب المستخدم الجديد، دون framework جديد أو تغيير backend. تبقى migrations متوافقة مع Supabase الحالي، ويظل بريد التطبيق والـcron على إعدادهما الحالي ما لم يتطلب تغيير callback المسارات الجديدة.

يعمل التنفيذ على فرع عمل من هذا المستودع، مع مراجعة/معاينة قبل دمجه إلى `main`. لا يُنشر إصدار حي ولا يُغيّر domain/metadata الأساسي إلى قيمة مخمّنة؛ تبقى `dev.itclub.one` كما هي حتى اعتماد الدومين الرسمي. لا تتم كتابات إنتاجية إلى قاعدة البيانات أثناء التطوير؛ migrations واختبارها على بيئة معزولة قبل أي ترحيل فعلي.

## ما بعد اعتماد الخطة

بعد اعتماد هذا الملف، تُحدّث قائمة `TODO.md` بعناصر نتائج مستقلة قبل التهيئة أو التنفيذ. يبدأ العمل بالتغييرات الآمنة والمتوافقة للمسارات والحراسة، ثم نماذج المحتوى والـCMS، ثم إعادة تصميم صفحات الموقع وربط بياناتها، مع إبقاء عمليات المقابلات قابلة للاستخدام طوال الانتقال. يبقى أي نشر أو ترحيل لقاعدة بيانات إنتاجية خطوة منفصلة لا تتم تلقائيًا.

## تعديل Hero والكروت — 18 نوفمبر 2026

المرجع الحي https://theseif.vercel.app/ هو مرجع تكوين وحركة مباشر. يُعاد Hero بتكوين مفتوح full-bleed؛ الشعار الأصلي لديه alpha بالفعل، فيظهر كبيرًا خلف الأشخاص بدون دائرة أو خلفية أو border مع drop-shadow وglow يتفاعل مع hover/focus. تظل الصور والأسماء والأدوار من المحتوى المنشور؛ وتظل الصور التي يعدلها CMS ذات الأولوية.

يُعاد THE CLUB, IN PRACTICE بحجم عنوان متوازن وصورة editorial تقنية جديدة بدل spotlight-stage. لا يُستخدم scroll opacity منخفض للنص المقروء على Paper. كروت tracks تستخدم لوح Paper وشكل featured cards في portfolio، مع media/copy متناوبين وpointer-following surface/border spotlight وتكبير طفيف وسهم تفاعلي وcounter/progress. تبقى ألوان tracks الستة مستقلة ولا يُستبدل مضمونها بمهارات أو ادعاءات شخصية.

يزال المستطيل/gradient backdrop الخاص بـClubNetwork مع المحافظة على alpha canvas الحقيقي. يصبح لون الـcore والضوء teal متسقًا، دون إزالة 3D أو إلغاء الرسم الكسول ووقفه خارج الشاشة. لا تتغير CMS/المقابلات/الحسابات أو APIs أو قاعدة بيانات الإنتاج.

## تعديل الأقسام والـlayouts — 18 نوفمبر 2026

About يصبح قسم التعريف في الصفحة الرئيسية /#about، لا وجهة /about مستقلة. تتحول روابط Nav/Footer/المحتوى إلى القسم نفسه، و/about يحافظ على الروابط القديمة بتحويل إلى /#about؛ sitemap لا يدرجه كصفحة مستقلة.

عرض tracks في Home يتحول من slider كروت أفقية إلى أقسام full-width تظهر فوق بعضها أثناء GSAP scroll، بألوان المسارات الأصلية ونصوص وصور CMS المعتمدة. الجوال والـreduced-motion يعرضان الأقسام في document flow دون pin/clipping؛ تبقى الروابط إلى /tracks#slug صالحة.

/Tracks يصبح معرضًا تحريريًا غنيًا: Hero قوي، فهرس مسارات قابل للاستخدام، مشاهد مختلفة لقدرات اللجان الموثقة، motion ذات غرض، وروابط إلى الأشخاص/الهيكل. لا تُختلق إنجازات أو أرقام أو أعمال أو أعضاء لتعبئة المشاهد. أي media مصممة تكون illustration واضحة، لا screenshot أو حدثًا مختلقًا.

يُزال ازدحام keylines/borders الزخرفية في صفحات الموقع العامة، مع بناء الفصل بالألوان والأسطح والفراغات. تبقى focus indicators والمعلومات/الحقول الوظيفية واضحة. Nav يحتفظ بالكبسولات الحالية لكن بأبعاد وpadding ثابتة متوازنة، بلا backdrop-filter أو ضبابية أو هالة عند scroll. إصلاح shell/type/spacing/overflow متسق عبر community/profiles/events/sponsors/alumni/contact؛ لا يشمل مسارات CMS والمقابلات والطلاب.


## توحيد Community وTracks — تعديل المستخدم الخامس

Community تتحول من صفوف قائمة صغيرة إلى portrait-card grids متجاوبة: القيادة والأعضاء جنب بعض، صور أكبر وأسماء وأدوار واضحة وteam focus معتمد وروابط profiles، مع الحفاظ على الهيكل والبحث والفلاتر وGSAP Flip. لا يُحذف أو يُخترع أي شخص أو منصب؛ الصور الأصلية أو initials عند غيابها، لا صور وجوه مولدة. على desktop عدة أعمدة، tablet عمودان، والجوال تدفق مقروء بمقاسات آمنة.

Tracks تحتفظ باستعراضها ومشاهدها وقدراتها الموثقة لكن تتبع نفس لغة Home: Night #05070a/Night2 #0b0e13/Paper #f3f4f6/Ink #0a0d12/Logo Teal #28cdb7، Montserrat/Alexandria، حاويات1400px وgutter موحد وradius10–12px، عناوين مثل Hero وليست حروف uppercase بتتلاصق؛ Paper panels وmedia/copy تشبه Showcase. تُلغى palette القديمة الثابتة وأي خط/عرض مختلف، وتستعمل tokens مركزية بنفس ألوان المسارات الأصلية. Motion تبقى مقروءة بلا opacity scrub منخفض للنص، ومع reduced-motion وcleanup. لا تتغير backend/API/CMS/Auth والمقابلات، ولا نشر أو migrations.


## تراكب صفحة Tracks مع scroll — 18 نوفمبر 2026

مشاهد /tracks نفسها تصبح stacked GSAP slabs على desktop: اللوح التالي يصعد فوق السابق مع scrub وpin داخل الصفحة، بنفس التصميم الحالي وألوان المسارات. يعاد استخدام محرك stack المشترك بمحدد منفصل عن Home لمنع تهيئة مزدوجة، وتظل anchors/index والعودة إلى #slug صحيحة مع keyboard/reduced-motion. الأوصاف الطويلة قابلة للقراءة داخل اللوح ولا تقص، بينما compact/no-JS/reduced-motion يحتفظون بالأقسام في document flow. لا تغيير محتوى أو API/Auth/CMS أو نشر إنتاجي.

## التصميم المعتمد النهائي — المرجع المصوّر 27 نوفمبر 2026

هذا التوجيه هو المرجع الحالي ويتجاوز تفاصيل Hero والصور والـHome stack والـcontainers السابقة: الصفحة الرئيسية landing page/portfolio للنادي بنفس ترتيب وتكوين الصورة تقريبًا، باختلاف محتوى وألوان IT Club. تحليل الأجزاء والأبعاد محفوظ في `docs/editorial-reference.md`.

**حركة التصميم:** editorial community landing، عناوين خفيفة متوسطة الوزن ومسطحات واسعة لا أسلوب SaaS داكن أو uppercase ضخم مضغوط. المبادئ: التكوين مطابق للمرجع؛ المحتوى منشور وصادق؛ سطح أساسي واحد full-width؛ الأيقونات والفراغات تحمل الهوية. فلسفة اللون: canvas أبيض `#fcfcfa`، حبر `#171c1b`، media رمادية `#eceeed`، Logo Teal `#28cdb7` مع teal ink `#087969` للنص المقروء؛ ألوان المسارات الأصلية لمسات مستقلة. لا غلاف رمادي خارجي ولا max-width مركزي يعطي إحساس container.

**التخطيط:** Header capsules فوق Hero فيديو full-bleed، ثم About centered prose/inline icon pills، Tracks كfeature card كبيرة ومعها بطاقتان صغيرتان وتحكم فعلي يعرض جميع المسارات، Events split heading/gray media وقائمة أحداث حقيقية، Community intro مع بطاقتي أشخاص حقيقيين، CTA gray icon scene يتوسطه message panel أبيض، Footer ليلي بالحجم والتوزيع المرجعي. لا قسم Identity منفصل أو صور stock. لوحة Tracks المستقلة تبقى rich scroll showcase متناسقة، لكن Home stack السابق يحل محله تكوين cards في الصورة الأخيرة.

**العناصر المميزة:** circles/capsules للـsection numbers والأزرار، lucide icons على أسطح رمادية بكل مواضع الصور غير Hero، بطاقات asymmetrical بحواف بسيطة. Hero يحتوي فيديو تجريدي تقني أصلي عن المواد والدوائر الإلكترونية، لا تصويرًا مزعومًا لفعالية أو أعضاء النادي؛ ملف MP4 حقيقي مع poster مقتبس منه، pause control وتوقف خارج الشاشة/عند إخفاء الصفحة وreduced-motion. لا تُستخدم الصورة المرجعية كأصل داخل الموقع.

**الحركة والتفاعل:** GSAP masked headline entrances، video parallax معتدل، About symbols drift/word accents، انتقالات carousel فعلية وscroll card lifts، stagger اجتماعي، CTA panel reveal وsymbol rotation؛ لا opacity scrub يبهت نصًا مقروءًا ولا pin طويل يغيّر نسب مرجع Home. احترام keyboard/touch/reduced-motion، وكل البيانات في DOM. مرجع الحركة [PageTransition.tsx](https://raw.githubusercontent.com/TheSeifDev/the-phantoms/main/src/components/layout/PageTransition.tsx) يستدعي [hexwave.ts](https://raw.githubusercontent.com/TheSeifDev/the-phantoms/main/src/lib/hexwave.ts): خلايا سداسية كبيرة تتوسع من أعلى المنتصف حسب المسافة، تبديل المسار بعد التغطية ثم dissolve. تطبيق IT Club يحتفظ بألوان Logo Teal/Night ويستخدم حجمًا responsive ومراحل cover/hold/reveal؛ لا wipe ناعم بخطوط أو أشكال صغيرة، مع الحفاظ على الـanchors والـscroll reset والتجاوز الكامل عند reduced-motion. العربية لمسات صحيحة لا نسخة منفصلة.

**الطباعة:** Montserrat 400–500 للعناوين، 400–500 للنص و600 metadata، tracking نحو -0.055em وline-height نحو1.03؛ Alexandria للنص العربي. Essence: student-led technology community turning curiosity into shared practice؛ curious / collaborative / deliberate. Voice: مباشر ودود بلا إنجازات مختلقة؛ “Curiosity deserves a community.” و“Find your people. Make something matter.”. Wordmark: شعار النادي القائم مع IT Club في capsule نظيف، Signature color Logo Teal.

**الهيكل والتنفيذ:** Home يقسم إلى `HomeHero`/`HeroVideo` و`EditorialHome` و`EditorialHomeMotion`، CSS Modules مع طبقة `public-editorial.css` للصفحات العامة، وHeader/Footer modules. تعدّل Community/Tracks/Events/Sponsors/Alumni/Contact بملفات ميزاتها لتتبع اللغة نفسها، وتحافظ على published content/filter/search/anchors والتواصل الفعلي. Profile والـcustom content/legal تأخذ shell/type النظام المشترك. عمليات Interview/Admin/Student/APIs/Supabase تظل untouched؛ لا migrations أو نشر إنتاجي. يُحفظ checkpoint المعاينة وفرع GitHub الموجود فقط بعد فحوص المصدر.

## تعديل الحركة والهوية — ملاحظة المستخدم 27 نوفمبر 2026، الساعة 15:18

هذا التوجيه الأحدث يستبدل canvas الأبيض/الورقي للواجهات العامة بطبقات **full dark mode + glassmorphism**، مع إبقاء تكوين الأقسام ومحتوى النادي الصادق وشعار IT Club وألوان tracks الأصلية كـaccents فقط. ينطبق على Home وCommunity/Profiles وTracks وEvents/Partners/Alumni/Contact وcustom/legal/register، داخل `.site-root` فقط؛ Admin/Interview/Student/Auth/APIs تظل خارج التغيير.

مرجع فقرة About المصوّرة يبقى بناؤها: عنوان/فقرة كبيرة متعددة الأسطر، icon chips inline بين الجمل، وعبارة BATU ككبسولة. يتكيف لونها إلى dark: الكلمات تبدأ muted-gray ثم تمتلئ تدريجيًا إلى cool-white/teal حسب `ScrollTrigger` progress؛ وتظهر كبسولات `</>`, BATU وbook بالتتابع مع scale/blur/rotation وglass fill، لا تبقى مجرد زخارف ساكنة. تكون الحركة قابلة للعكس فعليًا أثناء الرجوع بالتمرير، وتُظهر أشياء وتخفيها بوضوح دون إخفاء نص no-JS أو reduced-motion.

الحركة السابقة أثبتت وجود GSAP، لكن قياس Preview وجد فقط y=28px reveal وy=45px card lift وتحول accent متواضعًا؛ لذلك توجّه الحركة الآن إلى amplitudes ومسافة scrub ملحوظتين، masked/word-by-word text fill، glass-card entrances/exits، icon-chip entrances، مع section parallax/overlap محسوب. Motion حقيقية مرتبطة بموضع التمرير وليست CSS autoplay أو لقطة تُجمَّلها أداة الصورة؛ keyboard, touch, cleanups, mobile flow و`prefers-reduced-motion` محفوظة، والنص كامل القراءة في HTML.

في About الحالية، تمتد كلمات العبارة من muted-gray إلى white/teal، وتظهر ثلاث كبسولات inline (`</>`, `BATU`, الكتاب) بالتتابع. على الأجهزة المكتبية المؤهلة فقط تُثبّت فقرة About لفترة قصيرة تقارب 0.92 من ارتفاع viewport لتُقرأ حركة fill بوضوح؛ على compact/mobile تبقى في تدفق الصفحة الطبيعي بلا pin. جميع القيم نابعة من timeline scrubbed قابلة للعكس، بينما CSS baseline يبقي النص ممتلئًا والكبسولات ظاهرة عند no-JS أو reduced-motion.

## Tailwind والسلاسة وضغط الأصول — طلب المستخدم 27 نوفمبر 2026، الساعة 16:02

تنسيقات الواجهة العامة الفعلية تتحول من CSS Modules والطبقات العامة القديمة إلى Tailwind v4 utilities؛ يبقى ملف CSS مركزي صغير لتوكنات الثيم فقط وضرورات المتصفح/الحركة التي لا تمثل layout أو تصميمًا منفصلًا. يمكن تجميع utility strings الثابتة في ملفات TypeScript صغيرة لتجنب JSX ضخم، دون `@apply` wrappers أو تحميل CSS Modules. يستمر التصميم الداكن/الزجاجي والألوان والمحتوى والـanchors والوظائف، ولا يشمل هذا إعادة تصميم Admin/Interview/Student/Auth أو تعديل APIs.

السلاسة تعني تقليل عمليات paint/re-rasterization والـblur/clip-path أثناء التمرير، تخصيص transforms/opacity للمؤثرات المتحركة وتقليل backdrop blur في اللوحات الكبيرة المتراكبة، مع الحفاظ على About word-fill القابلة للعكس. لا تُضاف smooth-scroll library أو scroll hijacking لمجرد الاسم؛ أي تحسين يُقاس ويُذكر دون ضمان FPS على كل الأجهزة.

الأصول الحالية تُفحص وتُحسّن losslessly فقط: إزالة metadata/إعادة التغليف دون إعادة ترميز ضائع، وتحسين صور lossless إذا كان الملف الناتج أصغر مع تطابق البكسلات. لا جودة/أبعاد أقل تحت ادعاء عدم الفقد. الفيديو الحالي يبقى كما هو بصريًا. طلب فيديو16 ثانية أو64صور/frames مؤجل صراحة؛ لا توليد أو تحويل إلى sequence جديد الآن، ويُقدّم اختيار تقني مختصر للمستقبل.

## تعديل صفحة Community حسب المرجع — 27 نوفمبر 2026

/Community تبدأ بمشهد full-width ذي globe شبكي نقطي، هالة وأقواس مدار ووسوم للجان المنشورة، مع عنوان تحريري كبير وألوان Logo Teal، ثم تعرض اللجان المعتمدة مباشرة أسفل الـhero كمساحات showcase واسعة تحمل لون كل track ومهمة/مسؤوليات منشورة. تظل القيادة عند وجودها، يليها دليل الأعضاء القابل للبحث والتصفية وCTA الموجود. الاختيار يستلهم التكوين النابض من المرجع لا لوحة neon-green الخاصة به؛ لا يستخدم خلفية جديدة متنافرة مع Night الحالي. المشهد Three.js procedural خفيف بتحميل كسول وSVG fallback، pointer parallax/rotation مهذبين، GSAP entrance، زر إيقاف، تعليق خارج viewport/background/reduced-motion، وتحرير الموارد. لا مسودات أو سجلات CMS مخترعة: تصفية R&D محصورة في presentation الخاصة بـ/community؛ بقية الموقع والسجلات الأصلية دون تغيير. الحفاظ على العناوين والروابط والـkeyboard focus والـempty states.

## IT Club Store — 27 نوفمبر 2026
إضافة `/store` كعرض product-launch premium داخل هوية الموقع الحالية: Night/Logo Teal، full-width، Montserrat/Alexandria، Tailwind، مكونات Header/Footer المشتركة. Hero بالفست الحقيقي المرفق، showcase أمام/خلف مع GSAP scrub وستيج product plane ذي perspective، ثم صورتا الاستخدام الحقيقي في الفعاليات، ثم ID card + lanyard في Three.js procedural مع logo الموقع وmockup label واضحة لعدم وصول الصورة النهائية. لا توليد صورة فست بديلة أو تغيير شعارات/أشخاص الصور. تحريك typography والـproduct media بأحداث GSAP scoped/ScrollTrigger ومؤثرات cursor وpause/fallback؛ الهاتف/reduced-motion يظلان تدفقًا مقروءًا دون pin مع تعليق WebGL خارج الشاشة وتحرير موارده.
كتالوج صغير typed في `lib/store/catalog.ts`، واجهة العرض وkit builder في `src/components/store`، مشهد الـbadge الخفيف في `lib/visuals`، ومسار server metadata في `app/store/page.tsx`. إدراج Store في nav/footer والـroute manifest/public transition. تجهيز طلب يختار Vest + ID card + lanyard bundle بسعر المستخدم 250 EGP، أو ID + lanyard فقط للي دافع قبل كده أو Main Board، والكميات وsize preference. سعر الـID-only ومقاسات/مخزون الفست غير معتمدة، وكذلك قناة الدفع/الاستلام؛ إظهارها بوضوح كغير محسومة، ولا تُضاف بوابة دفع أو جدول/كتابة DB قبل معرفة اختيار المستخدم. إرسال mailto هو طلب استفسار غير مؤكد لا إيصال بيع. لا تعديل CMS/Admin/Interview/Student/Auth ولا نشر إنتاجي أو GitHub main.

### ملاحظات التنفيذ بعد معاينة Store

تُعرض الملفات المرفوعة عبر stable `/manus-storage/...` مباشرة (`unoptimized` في `next/image`) لتفادي local optimizer غير القادر على حل مسار المشروع. Desktop المؤهل فقط (viewport بعرض 851px فأعلى، hover/fine pointer) يستخدم pinned crossfade قصيرًا لصورتَي الفعاليات؛ mobile/الأجهزة اللمسية وreduced-motion/no-preference fallback يحتفظون بتدفق الصور في الـDOM. GSAP contexts وpointer listeners تُنظف وتُعاد تهيئتها عندما يتغير `prefers-reduced-motion` أو breakpoint. بطاقة Three.js procedural تستخدم UV coordinates لشعار النادي على الوجه، دون صورة أو بيانات اعتماد مختلقة. يطلب الـbuilder اختيارًا صريحًا لـAlready paid أو Main Board قبل تجهيز أي mailto يحتوي ID-only؛ يظل السعر منفصلًا عن subtotal إلى أن يؤكده الفريق.

## Awwwards pass — Home أولًا (27 نوفمبر 2026)

**المرجع المختار:** من [Awwwards Animation](https://www.awwwards.com/websites/animation/) اخترنا [Attio Offsite](https://offsite.attio.com/) كأقرب مرجع لفكرة نادي/مجتمع يعرض جلساته: عنوان ضخم بين كلماته نافذة media تتوسع للشاشة كاملة مع السكرول، فصول مرقمة بالأرقام الرومانية (I — Arrival)، وجدار صور لا نهائي. أضفنا من أساليب Awwwards العامة preloader بعداد، smooth scroll، cursor مخصص، شريط tracks أفقي مثبت، أرقام تعد، وmarquee ختامي ضخم.

**القرارات:** لا أيقونات زخرفية في Home أو الـheader/footer؛ أماكنها تصبح typography أو مقاطع حقيقية من فيديو الـHero أو شعار النادي. الأسهم تصبح glyph نصي (↗ →). الأيقونات الوظيفية فقط (فتح/قفل القائمة) تبقى. الأرقام المعروضة محسوبة من المحتوى المنشور فقط (عدد tracks/events/partners) وتختفي لو صفر. صور جلسات اللجان: manifest جاهز `lib/ui/session-gallery.ts`، وقسم Sessions يظهر تلقائيًا لما تتضاف الصور ولا يعرض placeholders.

**الحركة:** Lenis على الصفحات العامة فقط مع ScrollTrigger وgsap.ticker وتعطيل كامل مع reduced-motion. Hero داخل sticky stage: نافذة الفيديو تبدأ بين "IT" و"Club" وتتوسع بـclip-path inset إلى full-bleed، الكلمتان تبتعدان، ثم يظهر سطر "Curiosity deserves a community.". Preloader مرة واحدة لكل جلسة على Home فقط، بفولباك CSS يختفي ذاتيًا ولا يحجب المحتوى بدون JS. Tracks: pin أفقي على desktop fine-pointer؛ swipe/snap native على الموبايل. Cursor: dot + ring بـmix-blend مع label (View/Drag) للـfine pointer فقط.

## Content dashboard update (2026-12-01)
Extend the existing Supabase-based CMS instead of replacing recruitment authentication. Add an isolated content_staff role layer (editor/publisher), owner-created accounts and first-login password change. Keep owner authority in staff_members; membership is checked server-side and content publish RPCs enforce it. Redesign the competitions page using published event records tagged/classified hackathon or competition, never the old draft seed. UI keeps existing dark editorial visual language and distinguishes drafts from public snapshots.

User override: use new Neon it-club Postgres for independent email/password content accounts, opaque server-validated sessions and content data. Supabase remains only in untouched legacy recruitment modules. Do not depend on Supabase for the new dashboard or public content. Owner bootstrap is offline, one-time and requires owner email; no public signup. R2 handles public cover images through authenticated server uploads.

## 2026-12-01 — Awwwards Content Studio revision
User rejected the previous login/dashboard design. Use a full-bleed asymmetric editorial login, oversized Night/Paper/Logo Teal typography, fine rules, editorial numbers and an expansive content workspace rather than generic SaaS cards. Match existing IT Club public pages. GSAP kinetic entrances, mask reveals, collection staggers, navigation indication and editor/drawer transitions must be scoped, cleaned up and respect reduced motion. Keep all Neon auth/role/draft/publication behavior intact. Connect the existing Vercel hosting to Neon as requested and expose the actual Preview for review.

## 2026-12-01 — Public-site identity correction (supersedes Night/Paper studio)
المستخدم رفض اتجاه Login/Dashboard السابق وطلب أن يكونا شبه الـpublic pages نفسها، Awwwards وGSAP. المرجع الفعلي src/components/site/public-theme.css وCommunityHero/EditorialHome/editorial kit: all-dark #05070a/#0a1016، زجاج داكن، Logo Teal #28cdb7/#52e8d1، Montserrat بوزن400 وعناوين كبيرة tight-tracking، عربي Alexandria، gutter20–64px، surfaces radius18–22px وpills. لا لوحة بيضاء/cream، لا خط عمودي تحريري وأرقام زائدة، لا إعادة تسويق dashboard فارغ ببطاقة Make the public site. Login واجهة dark hero+glass access عملية، وDashboard مساحة واضحة بنفس هوية الموقع وبأحجام نص/حقول مقروءة. GSAP mask/stagger/3D pointer response بمقاس هادف، لا scroll hijack للحقول ولا replay عند typing؛ reduced-motion وcleanup وfunctional auth/roles/publication محفوظة. إعادة استخدام أصول الموقع وشعاره، دون توليد صور أو تعديل APIs/Neon/المحتوى/الإنتاج. تحديث نفس فرع التصميم وPR #5 ثم عرض Preview.

## 2026-12-01 — Department permissions, live events and people media
Latest user: replace disliked sidebar with public-style compact workspace navigation, server-enforced OC event/hackathon-only, HR store+tracks-only, PR partners-only, Owner all; roles editor/publisher still control draft vs publish. Non-owner without assigned department fails closed. Owner assigns department on create/update accounts. HR Store is page kind slug store only, wired public Store content without changing established product/order pricing contracts. Events nearest confirmed upcoming/live entry first, countdown, truthful near/live status using startsAt/endsAt, explicit registrationStatus+safe URL; no invented dates. Leadership supervisor/head/vicehead/leader gets wider reference-inspired portrait cards, overlapping portrait layers, accessible modal with name/summary/available social links; no private contact details published. Read supplied spreadsheet via connected gws and import only verified leadership names/roles/photos, preserve originals private, compressed files in public/people and CMS-editable member records. Never put originals in public. App-side FFmpeg compression for uploads before database persistence, WebP max250KiB (quality/size iterations, reject if impossible), bounded input4MiB, metadata stripping, server validation; new Neon media table bytea + public/published media reader and authenticated draft previews. No R2 activation/billing. Existing recruitment untouched; additive content schema only. Testing writes isolated fixtures, no public test publication. Preview branch/PR5, not automatic production UI merge.
