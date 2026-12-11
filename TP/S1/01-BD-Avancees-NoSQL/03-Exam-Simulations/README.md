# 📝 محاكاة امتحان BD Avancées & NoSQL (`EXAMEN BD Avancées.pdf`)

حاول كتابة الحلول بنفسك في ورقة أو ملف SQL/CQL قبل مراجعة التصحيح في `4GI-Academy`:

## التمرين 1 — شجرة الإحالة (`CTE Récursive` & `Trigger`)
لديك الجدول `Utilisateur(id, nom, #invite_par)`.
1. اشرح كل سطر في استعلام `WITH RECURSIVE Invites` لإيجاد جميع المدعوين (المباشرين وغير المباشرين) للمستخدم `id = 1`.
2. إذا كان نظام SGBD لا يدعم الاستعلامات التكرارية، اقترح حلاً يعتمد على جدول مساعد و **Trigger** وفق آلية `E-C-A`.

## التمرين 2 — التحكم الزمني بالوصول عبر `VIEW`
لديك الجدول `Commande(id_commande, #id_client, date_commande, montant)`.
- المطلوب: إنشاء عرض `V_Commandes_Travail` يمنع أي قراءة خارج **الإثنين–الجمعة من 09h00 إلى 16h00** باستعمال `CURRENT_TIMESTAMP` و `EXTRACT(DOW/HOUR FROM ...)`.

## التمرين 3 — Cassandra CQL (`Exam NoSQL_Rattrapage.pdf`)
على جدول `Restaurant(id, Name, borough, CuisineType)` حيث `PRIMARY KEY(id)`:
- اكتب استعلامات CQL لجلب كل المطاعم، مطعم رقم `41569764`، وناقش لماذا يتطلب التصفية بـ `borough = 'BROOKLYN'` فهرساً أو جدولاً موجهاً بالاستعلام.
