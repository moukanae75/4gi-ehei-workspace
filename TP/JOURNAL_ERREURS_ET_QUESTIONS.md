# 🛡️ سجل أخطائي وأسئلتي وملاحظاتي الهندسية (4GI Learning Journal)

> يتم تحديث هذا الملف تلقائياً من قاعدة بيانات `4GI-Academy` (`academy.db`) لضمان عدم تكرار أي خطأ ومراجعة كل سؤال وملاحظة.

## 1. أخطاء برمجية وقعتُ فيها وكيف أتجنب تكرارها (Mistakes & Golden Rules)

### [📌 قيد المراجعة] أخطاء بنية XML في pom.xml (الوسم الجذري والجمع مقابل المفرد) (`s1-devops-usine` | `Maven XML / pom.xml`)
- **الخطأ / الملاحظة:** نسيان `<project xmlns="...">...</project>` و`<modelVersion>4.0.0</modelVersion>`، وضع إعدادات المترجم خارج `<properties>`، كتابة الإضافات كنص، والخلط بين حاوية الجمع (`<dependencies>`, `<plugins>`) وعنصر المفرد (`<dependency>`, `<plugin>`).
- **الحل / الإجابة:** وضع حاوية جمع واحدة `<dependencies>` بداخلها عدة `<dependency>`، وحاوية `<plugins>` واحدة بداخلها عدة `<plugin>` داخل `<build>`، مع إغلاق `</project>` في النهاية.
- **القاعدة الذهبية لمنع التكرار:** قاعدة XML في Maven: **الجمع يحيط بالمفرد** (`<dependencies>` ← `<dependency>`، و`<plugins>` ← `<plugin>`)، واختبر ملفك فوراً بـ `mvn validate`.

### [📌 قيد المراجعة] أخطاء Session و RedirectToAction في UsersController (`s1-dotnet-ado` | `ASP.NET Core Session & Redirect`)
- **الخطأ / الملاحظة:** حفظ الدخول في `ViewBag` بدل `Session`، خطأ إملائي `RedirectToAcyion`، نسيان `;` بعد `HttpContext.Session.Clear()`، وعكس ترتيب المعاملات في `RedirectToAction("Index", "Login")`.
- **الحل / الإجابة:** استخدام `HttpContext.Session.SetString("login", login);`، وتصحيح التوجيه إلى `RedirectToAction("Login", "Users")`.
- **القاعدة الذهبية لمنع التكرار:** تذكّر ترتيب `RedirectToAction`: أولاً اسم الـ **Action** ثم اسم الـ **Controller** — `(Action, Controller)` — و`ViewBag` يموت بنهاية الطلب بينما `Session` يبقى عبر الصفحات.

### [📌 قيد المراجعة] أخطاء الفورم في Razor (وسم form، مسار الـ View، وخاصية name) (`s1-dotnet-ado` | `Razor / HTML Forms`)
- **الخطأ / الملاحظة:** 1) كتابة `<from methode="post">` (خطأ `RZ1034`).
2) وضع `Login.cshtml` داخل `Views/Todo/` بدل `Views/Users/`.
3) نسيان `name="login"` و `name="password"` داخل `<input>`، فتصل القيم للكنترولر `null`.
- **الحل / الإجابة:** استخدام `<form method="post">`، وضع الملف في `Views/Users/Login.cshtml`، وإعطاء كل `<input>` خاصية `name` مطابقة تماماً لاسم بارامتر الـ Action.
- **القاعدة الذهبية لمنع التكرار:** تحقق دائماً من ثلاثية الفورم: المسار الصحيح (`Views/<Controller>/<Action>.cshtml`)، التهجئة (`<form method="post">`)، ومطابقة `name` لأسماء بارامترات دالة `[HttpPost]`.

### [📌 قيد المراجعة] تسمية الـ Action الافتراضي باسم غير Index يُرجع 404 (`s1-dotnet-ado` | `ASP.NET Core Routing`)
- **الخطأ / الملاحظة:** تسمية الدالة `Todo()` وملف العرض `Views/Todo/Todo.cshtml` بينما نمط التوجيه في `Program.cs` هو `{controller=Home}/{action=Index}/{id?}`، فزيارة `/Todo` ترجع 404.
- **الحل / الإجابة:** تسمية الدالة الافتراضية `Index()` وملفها `Views/Todo/Index.cshtml` (أو الدخول عبر `/Todo/Todo`).
- **القاعدة الذهبية لمنع التكرار:** الـ Action الرئيسي لأي Controller يجب أن يُسمى `Index()` وملف العرض الخاص به `Index.cshtml` ليفتح مباشرة على `/اسم_الكنترولر`.

### [📌 قيد المراجعة] كتابة namespace ثانٍ بدل using عند استيراد الفلاتر (`s1-dotnet-ado` | `C# Namespaces`)
- **الخطأ / الملاحظة:** كتابة `namespace mymvcapp.Filters;` تحت `namespace mymvcapp.Controllers;` داخل `TodoController.cs` عند محاولة استخدام `[AuthFilter]`.
- **الحل / الإجابة:** استيراد الفلاتر يتم عبر `using mymvcapp.Filters;` في الأعلى، وليس بتعريف `namespace` جديد.
- **القاعدة الذهبية لمنع التكرار:** قاعدة ذهبية: لكل ملف `namespace` واحد فقط يعرّف مكانه؛ أما استدعاء ملفات من مجلدات أخرى فيكون دائماً بـ `using`.

### [📌 قيد المراجعة] خطأ CS0118 بسبب كتابة namespace mymvcapp.Controller (بالمفرد) (`s1-dotnet-ado` | `C# Namespaces`)
- **الخطأ / الملاحظة:** كتابة `namespace mymvcapp.Controller;` بدون حرف `s`، مما جعل المترجم يظن أن `Controller` في `: Controller` هو اسم الـ namespace وليس الكلاس الأم (`CS0118: 'Controller' est un espace de noms mais est utilisé comme un type`).
- **الحل / الإجابة:** استخدام صيغة الجمع دائماً المطابقة لاسم المجلد: `namespace mymvcapp.Controllers;`.
- **القاعدة الذهبية لمنع التكرار:** اسم الـ namespace في C# يجب أن يطابق اسم المجلد بالجمع (`Controllers`, `Models`, `Filters`) حتى لا يتصادم مع اسم الكلاس الأم `Controller`.

### [📌 قيد المراجعة] نسيان استيراد Microsoft.AspNetCore.Mvc في الكنترولر (`s1-dotnet-ado` | `C# / ASP.NET Core MVC`)
- **الخطأ / الملاحظة:** كتابة `public class TodoController : Controller` بدون `using Microsoft.AspNetCore.Mvc;`، مما يمنع المترجم من التعرف على `Controller` و `IActionResult`.
- **الحل / الإجابة:** إضافة `using Microsoft.AspNetCore.Mvc;` في أعلى كل ملف Controller و Filter.
- **القاعدة الذهبية لمنع التكرار:** عند إنشاء أي ملف Controller أو Filter جديد، ابدأ دائماً بـ `using Microsoft.AspNetCore.Mvc;` ثم `namespace mymvcapp.Controllers;`.

## 2. أسئلتي المفاهيمية وإجاباتها المركزة (Questions & Answers)

### [📌 قيد المراجعة] ما معنى <scope> والهدف الأساسي من TP_MAVEN_SCOPE؟ (`s1-devops-usine` | `Maven Scopes & Shade`)
- **السؤال / المشكل:** ما هو `<scope>` وما الغرض الأساسي من تمرين `TP_MAVEN_SCOPE`؟
- **الحل / الإجابة:** `<scope>` يحدد ظهور المكتبة في مسارات **Compile / Runtime / Test** والحزم النهائي:
- `compile`: في الكود الرئيسي والتشغيل والاختبار (`commons-codec`).
- `runtime`: في التشغيل والاختبار فقط (`h2` لأن الكود يستخدم `java.sql.DriverManager` فقط).
- `test`: في الاختبارات فقط ولا تُحزم في الإنتاج (`junit-jupiter`).
- `provided`: للترجمة والاختبار ويوفرها السيرفر عند التشغيل.
والـ **Fat JAR (`maven-shade-plugin`)** يدمج `compile + runtime` مع `Main-Class` و`META-INF/services` ليعمل بـ `java -jar` بدون تضمين `test`.
- **القاعدة الذهبية لمنع التكرار:** اختر أضيق `<scope>` ممكن: إذا لم تكتب `import` للمكتبة في `src/main/java` (مثل JDBC Driver)، فمكانها `runtime` وليس `compile`.

### [📌 قيد المراجعة] الفرق بين mvn validate / compile / test / package و mvnw (`s1-devops-usine` | `Maven Lifecycle`)
- **السؤال / المشكل:** ما الفرق بين `mvn validate` و`mvn compile` و`mvn test` و`mvn package` وما هو `mvnw`؟
- **الحل / الإجابة:** مراحل Maven تراكمية بالترتيب:
- `validate`: يفحص `pom.xml` وهيكل المشروع فقط.
- `compile`: يترجم `src/main/java` إلى `target/classes`.
- `test`: يترجم ثم يشغّل اختبارات `src/test/java`.
- `package`: ينفّذ `test` ثم يبني الـ `.jar` في `target/` (ويتوقف لو فشل أي اختبار).
- `mvnw` (**Maven Wrapper**): سكربت يثبّت نفس إصدار Maven لكل الفريق وCI/CD.
- **القاعدة الذهبية لمنع التكرار:** في الامتحان: تشغيل `mvn package` ينفّذ `validate` و`compile` و`test` تلقائياً قبله؛ وإذا فشل `test` لا يُنشأ الـ JAR.

### [📌 قيد المراجعة] لماذا استبدلنا الوراثة بـ Action Filters في TP Todos؟ (`s1-dotnet-ado` | `ASP.NET Core Filters`)
- **السؤال / المشكل:** ما هي المشاكل التي واجهناها في TP Todos وكيف حلّتها الـ Action Filters؟
- **الحل / الإجابة:** 1. **التكرار (Copier-Coller):** حذفنا `if (Session == null)` من 7 دوال.
2. **مبدأ SOLID (O):** لا يجوز تعديل الكلاس الأم `Controller`.
3. **إيقاف التدفق:** `OnActionExecuting` نوعها `void` و`Response.Redirect` لا توقف التنفيذ، فاستخدمنا `context.Result = new RedirectToActionResult(...)`.
4. **التعميم الإجباري:** الفلتر يوضع على الكنترولر أو على Action محدد.
5. **انعدام الوراثة المتعددة في C#:** بدل الوراثة من 3 كلاسات، نضع `[AuthFilter]` و`[ThemeFilter]` و`[LogFilter]` معاً فوق الكنترولر.
- **القاعدة الذهبية لمنع التكرار:** كل منطق عرضي يتكرر قبل أو بعد الـ Actions (مصادقة، ثيم، تسجيل Logs) يُعالج بـ `ActionFilterAttribute` ويوقف التنفيذ عبر `context.Result`.

### [📌 قيد المراجعة] ما هو أمر إنشاء وتشغيل تطبيق ASP.NET Core MVC جديد؟ (`s1-dotnet-ado` | `.NET CLI`)
- **السؤال / المشكل:** la commande pour créer une nouvelle application MVC dotnet
- **الحل / الإجابة:** ```powershell
dotnet new mvc -n MonAppMvc
cd MonAppMvc
dotnet watch run
```
(`dotnet run` للتشغيل العادي، و`dotnet watch run` لإعادة التشغيل التلقائي عند الحفظ).
- **القاعدة الذهبية لمنع التكرار:** استخدم `dotnet watch run` أثناء التطوير لتجنب إيقاف وإعادة تشغيل التطبيق يدوياً في كل تعديل.

## 3. ملاحظات هندسية وتقنية مهمة (Engineering Observations)

### [📌 قيد المراجعة] خطأ قفل الملف MSB3027 / MSB3021 أثناء dotnet build (`s1-dotnet-ado` | `MSBuild / Windows`)
- **الخطأ / الملاحظة:** فشل `dotnet build` برسالة `The process cannot access the file 'mymvcapp.exe' / 'mymvcapp.dll' because it is being used by another process`.
- **الحل / الإجابة:** التطبيق كان لا يزال مشغّلاً في نافذة طرفية سابقة (`dotnet run`). أوقف العملية المفتوحة بـ `Ctrl+C` قبل إعادة البناء أو استخدم `dotnet watch run`.
- **القاعدة الذهبية لمنع التكرار:** على Windows، أي عملية `dotnet run` مفتوحة تقفل `.exe` و`.dll` وتمنع البناء الجديد حتى توقفها بـ `Ctrl+C`.
