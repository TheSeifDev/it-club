# Claude Code kit for IT Club

الملفات دي معمولة عشان تتسلم لـClaude Code مع مشروع `TheSeifDev/it-club`:

- [تسليم الحالة والمهمة المفتوحة](./claude-handoff.md): آخر حالة مؤكدة، المطلوب التالي، المتابعات المعلقة، وتعليمات بدء واضحة.
- [دليل الموقع والمعمارية](./club-site-playbook.md): الهوية الحالية، تنظيم الكود، الحركة، المحتوى، الأمان، والفحوص.
- `.claude/skills/itclub-public-site/SKILL.md`: Skill لتصميم وتطوير صفحات الموقع العام.
- `.claude/skills/itclub-site-ops/SKILL.md`: Skill لمحتوى الموقع وCMS والحجوزات والتكاملات.

Claude Code يقرأ Skills المشروع من `.claude/skills/<skill-name>/SKILL.md`. بعد وضع الملفات في جذر نسخة الـrepo، افتح Claude Code من جذر المشروع. لو Skills مش ظاهرة في الجلسة الحالية، ابدأ جلسة جديدة أو اطلب منه قراءة ملفي `SKILL.md` يدويًا.

ابدأ كل مهمة بقراءة `docs/claude-handoff.md` و`docs/club-site-playbook.md`، ثم اتبع الدليل الخاص بالجزء الذي ستعدله. الـhandoff زمني وقد يتقادم؛ افحص Git والملفات والـenvironment من جديد قبل التنفيذ، ولا تعتبر أي secret موجودًا لمجرد أنه مذكور ضمن إعداد مطلوب.
