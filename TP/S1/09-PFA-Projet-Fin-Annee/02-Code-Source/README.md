# 💻 02 — Code Source, Git Flow & CI (PFA)

- استخدم فروعاً نظيفة: `main` (مستقر للعرض)، `develop` (التكامل)، و `feature/<nom>` لكل ميزة.
- التزم بصيغة **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`).
- تأكد من وجود `.gitignore` يمنع رفع `.env` و `node_modules/` و `bin/` و `obj/` و `target/`.
- أضف اختبارات وحدوية (JUnit 5 / xUnit / pytest) لأهم دوال منطق الأعمال.
