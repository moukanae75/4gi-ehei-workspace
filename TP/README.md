# 🛠️ فضاء التطبيق العملي 4GI — Espace Travaux Pratiques (`TP/`)

مرحباً بك في مجلد **`TP/`** المخصص للتطبيق العملي والتمارين الموجهة والمرتبط مباشرة بمنصة **`4GI-Academy`**.
هنا تكتب الحلول بيدك انطلاقاً من قوالب نظيفة (`TODO`) متوافقة مع دروس وامتحانات أساتذة **EHEI Oujda — 4ème Année Génie Informatique**.

---

## 📂 هيكلة المجلد (`Structure`)

- **`TP/S1/`**: تمارين وأعمال تطبيقية لجميع مواد الفصل الأول (مع الفرنسية التقنية و الـ PFA):
  - `01-BD-Avancees-NoSQL/` — SQL3, Vues/CTE/Triggers, MongoDB, Cassandra, Redis *(Pr. Benkoudad)*
  - `02-DotNet-ASP-Core-ADO/` — C# 12/.NET 8, LINQ, ASP.NET Core MVC, Filters, ADO.NET *(Pr. Mani)*
  - `03-Programmation-Parallele-Repartie/` — Threads, Sockets TCP/UDP, RPC, Java RMI *(Pr. Berraajaa)*
  - `04-Techniques-IA-Python-ML/` — Python, NumPy, Descente de Gradient, Régression, Naive Bayes, ID3 *(Pr. Chehabi)*
  - `05-Usine-Logicielle-DevOps/` — Git Flow, Maven, JUnit 5/TDD, CI/CD, Docker *(Pr. Haddouti)*
  - `06-Reseaux-Securite/` — Subnetting CIDR/VLSM, VLANs, ACL, TLS, IDS/IPS, Zero Trust *(Pr. Abad)*
  - `07-Symfony-Framework/` — PHP 8 MVC, Routing, Twig, Doctrine ORM, Forms, Voters *(Pr. Khadiri)*
  - `08-Langues-Entretien-IT/` — Décryptage Français Technique 4GI & Entretiens FR/EN
  - `09-PFA-Projet-Fin-Annee/` — Cadrage, UML, Git/Scrum, Rapport & Soutenance
- **`TP/S2/`**: أعمال تطبيقية لمواد الفصل الثاني (ASP.NET Core Web API & EF Core, Spring Boot, IA Avancée, AWS, DevOps Avancé, Big Data, Entrepreneuriat).
- **`TP/Tech-Dojo-Playground/`**: مساحة تجارب حرة مصنفة حسب اللغة (`csharp/`, `java/`, `python/`, `sql-nosql/`, `php/`).

---

## 🔄 روتين المذاكرة اليومي المقترح مع `4GI-Academy`
1. اقرأ الخطوة الذرية (**Step**) داخل `4GI-Academy` وأجب عن تمرين الفهم (+ التصحيح التفاعلي).
2. افتح المجلد الموافق في `TP/S1/` أو `TP/S2/` وأكمل مهام **`TODO`** بيدك دون نسخ الحل الجاهز أولاً.
3. اختبر كودك عبر الطرفية أو عبر **مختبر Tech Dojo** في `4GI-Academy`.
4. راجع بطاقات الحفظ (**Flashcards SM-2**) في نهاية الجلسة.

---

## ⚡ أوامر التشغيل السريعة (`Quick Run Commands`)

```powershell
# Python 3.13
python tp_script.py

# .NET 8 (C#)
dotnet build
dotnet run

# Java / Maven / JUnit 5
mvn clean test
mvn package

# Git (إنشاء فرع تمرين نظيف)
git status
git switch -c tp/exercice-1

# MongoDB Shell (mongosh) & Docker Redis
mongosh < tp_mongodb.js
docker run -d --name redis-tp -p 6379:6379 redis

# PHP 8 / Symfony
php -S 127.0.0.1:8000
symfony server:start
```
