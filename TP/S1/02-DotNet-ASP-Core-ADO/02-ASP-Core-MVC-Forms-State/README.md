# 🌐 TP ASP.NET Core MVC : Routing, Formulaires, State & Action Filters

مشاريع تطبيقية مبنية على دروس الأستاذ ماني:

1. **`MathController` (Cours 3 — Principes de base):**
   - أنشئ متحكم `MathController` بالدوال: `Index`, `ShowNumber(int id)`, `ShowSum(int a, int b)`, و `Suivi(int n)` (يعرض الأعداد العشرة الموالية في Razor).
   - اضبط المسار الافتراضي في `Program.cs` دون HTTPS إجباري في التطوير.
2. **`ProduitVM` + `[ValidateAntiForgeryToken]` (Cours 4 — Formulaires):**
   - أنشئ كلاس `ViewModels/ProduitVM.cs` بخصائص `Libelle` (`[Required]`, `[MinLength(3)]`) و `Prix` (`[Range(0.01, ...)]`).
   - تحقق في `[HttpPost]` عبر `ModelState.IsValid` وأضف `[ValidateAntiForgeryToken]` مع `asp-action` في Razor.
3. **Authentication + `TodosController` + `AuthFilterAttribute` (Cours 5 & 6 — State & Filters):**
   - فعّل `builder.Services.AddSession(...)` و `app.UseSession()` في `Program.cs` (بعد `UseRouting()`).
   - خزّن قائمة `List<TodoVM>` في `HttpContext.Session` باستعمال `JsonSerializer`.
   - أنشئ كلاس `AuthFilterAttribute : ActionFilterAttribute` يوقف التنفيذ عبر `context.Result = new RedirectToActionResult(...)`.
