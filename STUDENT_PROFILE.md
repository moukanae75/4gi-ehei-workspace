# 🧭 ملف المتعلم المتطور — Student Adaptive Learning Profile (4GI EHEI)

> **ملاحظة للوكيل (Agent):** هذا الملف حيّ ومتطور. اقرأه عند بداية أي جلسة مراجعة أو تطبيق، وحدّثه كلما أتقن الطالب مفهوماً جديداً، أو اكتشفت نقطة ضعف متكررة، أو أسلوب شرح أثبت فعاليته معه.

---

## 1. كيف يتعلم الطالب بأفضل شكل؟ (Observed Learning DNA)
- **نقاط القوة:**
  - تفكير نقدي وهندسي ممتاز؛ لا يكتفي بالحفظ ويسأل دائماً «لماذا؟» و«كيف يعمل هذا خلف الكواليس؟».
  - يستوعب المفاهيم المعقدة بسرعة كبيرة بمجرد تبسيطها إلى **5–6 أسطر كود خام بدون "سحر" أطر العمل** (مثال: استوعب DI فوراً حين رآها بسطر `new` ظاهر).
  - صريح جداً مع نفسه حول مستوى فهمه الحقيقي (يعترف فوراً عند وجود نقل أعمى أو تخمين).
- **أسلوب الشرح الأكثر فعالية معه:**
  - **مفهوم ذري واحد فقط في كل خطوة** (منع التخمة المعرفية `Cognitive Overload`).
  - **البدء من الصفر الخام** (Console / ملف واحد بسيط) قبل الانتقال لإطار العمل الكامل (`ASP.NET Core`, `Symfony`, `Spring Boot`).
  - **تطبيق يدوي من الذاكرة (5–8 أسطر)** بدون كود جاهز للنقل، مع فحص أخطاء المترجم بيده.
  - **الربط بين المواد** (مثلاً: ربط `wwwroot/` في `.NET` بـ `public/` في `Symfony`، و`Pipeline` في MVC بـ `CI/CD` و`MongoDB Aggregation`).
- **نقاط انتباه متكررة (يجب مراقبتها بلطف):**
  - حساسية حالة الأحرف في `#C` و`Java` (`interface` vs `Interface`, `Send` vs `send`, `Controllers` vs `Controller`).
  - بنية ملفات الإعداد (`pom.xml`: الجمع يحيط بالمفرد `<dependencies><dependency>`).
  - التمييز الدقيق بين **`Compile Time`** (فحص الأنواع فقط) و**`Runtime`** (فحص القيم وتنفيذ الكود).

---

## 2. خريطة التقدم عبر جميع مواد 4GI (تُحدَّث باستمرار)

| الفصل | المادة | المستوى الحالي | مفاهيم أُتقنت ✅ | نقاط تحتاج تثبيتاً 📌 |
| :---: | :--- | :--- | :--- | :--- |
| S1 | **Programmation .NET & ADO.NET** | قيد التأسيس | `Program.cs` Pipeline, `UseStaticFiles` (`wwwroot/`), `Session`, `Action Filters` (`AuthFilter` مكتوب بيده), فكرة DI في 6 أسطر | أساسيات `#C` في Console (الجلسات 1–4: `Class/Constructor`, `List<T>`, `Interface`, `Abstract`), ثم `ADO.NET` |
| S1 | **Usine Logicielle (DevOps)** | جيد | `Compile Time vs Runtime`, `POM / GAV / ~/.m2`, `Dependencies vs Plugins`, `Maven Scopes` (التجربة A), `Standard JAR vs Fat JAR`, `Git Staged/Unstaged`, تتبع `JUnit 5` | استكمال مراجعة النقاط 3–6 (`Scopes` + `Surefire src/test/java` + `Mockito` + `Git Flow`) وإعادة محاكي الامتحان |
| S1 | **Symfony Framework** | في البداية | تم تنظيم 3 دروس PDF (`Composer`, `Docker`, `Docker Compose`) + تفريغ 3 حصص صوتية | البدء بتثبيت `Composer / PSR-4` و`Docker Compose` ثم `Controllers / Twig / Doctrine` |
| S1 | **Bases de Données Avancées & NoSQL** | لم تبدأ المراجعة بعد | — | `SQL3` ثم `MongoDB CRUD & Aggregation` + امتحانات Benkoudad |
| S1 | **Techniques de l'IA** | لم تبدأ المراجعة بعد | — | `Python / NumPy`, `Régression`, `Gradient Descent`, `Arbres & Naive Bayes` |
| S1 | **Prog. Parallèle & Systèmes Répartis** | لم تبدأ المراجعة بعد | — | `Threads / Synchronisation`, `Sockets / Calcul réparti` + صور الامتحانات |
| S1 | **Réseaux & Sécurité** | لم تبدأ المراجعة بعد | — | `OSI / TCP-IP`, `Subnetting CIDR`, `Sécurité / TLS / Firewall` |
| S1 | **Langues Étrangères 7** | لم تبدأ المراجعة بعد | — | الفرنسية التقنية (`Verbe + Entité + Condition`) + مقابلات IT |
| S2 | **ASP Core EF / Spring Boot / AWS / DevOps Avancé / IA Avancée / Big Data** | مؤجلة حتى S2 | — | تُفعّل بنفس المنهجية التدريجية عند بدء الفصل الثاني |

---

## 3. سجل التطور (Evolution Log)
- **2026-11-24:** إنشاء منصة `4GI-Academy` وتنظيم مجلدات `TP/` وتفريغ 8 حصص صوتية (14.69 ساعة).
- **2026-12-02 / 03:** تطبيق `TP Todos + Filters` و`TP Maven Scope` + إضافة نظام سجل الأخطاء `TP/JOURNAL_ERREURS_ET_QUESTIONS.md`.
- **2026-12-08 / 10:** تشخيص التخمة المعرفية والاتفاق على منهجية **التدرج الهادئ (مفهوم واحد + كود خام بدون سحر + كتابة يدوية بدون نقل)**.
- **2026-12-11:** تفعيل نظام التعلم المتطور عبر [`AGENTS.md`](file:///c:/Users/mouka/Downloads/dotnet/AGENTS.md) و`STUDENT_PROFILE.md` لتطبيقه على جميع المواد.
