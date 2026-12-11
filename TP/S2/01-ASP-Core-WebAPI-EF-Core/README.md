# 01 — ASP.NET Core Web API, Microservices (JWT + YARP) & Entity Framework Core

> **المادة / Module** : `s2-asp-ef` — الأستاذ محمد عادل ماني (MANI Mohammed Adil)  
> **المراجع الأصلية** : `4GI-ehei/S2/ASP CORE ENTITY FRAMEWORK/cours/` (`8` إلى `17`)

---

## 🎯 أهداف التطبيق / Objectifs Pratiques
1. بناء واجهة **RESTful Web API** باستخدام `ControllerBase` وأكواد HTTP الدقيقة (`200`, `201 CreatedAtAction`, `204 NoContent`, `400`, `404`, `409 Conflict`, `422 UnprocessableEntity`).
2. تفعيل التوثيق التفاعلي عبر **OpenAPI + Scalar (`Scalar.AspNetCore`)** وحل مشكلة **CORS**.
3. توليد والتحقق من رموز **JWT (HS256)** وإعداد بوابة **YARP API Gateway**.
4. نمذجة العلاقات في **EF Core (Code First)** (`1-N C4`, `N-N Porteuse` عبر `[PrimaryKey]`) واستعلامات **LINQ** المحسنة (`AsNoTracking`, `Include`, `Skip/Take`).

---

## 📂 محتوى المجلد / Contenu
- `01-WebAPI-JWT/ProductsController_Starter.cs` : قالب متحكم CRUD RESTful + إعداد JWT/CORS مع مهام `TODO`.
- `02-EntityFramework-LINQ/LinqExercises.cs` : تمارين نمذجة `LigneCommande` واستعلامات LINQ من المحاضرات `13`–`16`.

## ✅ قائمة التحقق / Checklist
- [ ] إرجاع `CreatedAtAction` في `POST` و`Conflict()` عند تكرار `Libelle`
- [ ] ربط `DbContext` عبر `AddDbContext` في `Program.cs`
- [ ] تطبيق `.AsNoTracking()` على استعلامات القراءة فقط (`GET`)
- [ ] تجربة التوثيق التفاعلي على `/scalar/v1`
