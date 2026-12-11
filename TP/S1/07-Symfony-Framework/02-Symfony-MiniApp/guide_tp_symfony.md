# 🚀 Guide TP Mini-App Symfony 7 (Pr. Khadiri)

## خطوات التطبيق العملي
1. **إنشاء المشروع:** `symfony new mon_projet_4gi --webapp`
2. **إنشاء كيان `Cours` (Doctrine Entity):**
   ```bash
   php bin/console make:entity Cours
   # حقول: titre (string), heures (int), auteur (string)
   php bin/console make:migration
   php bin/console doctrine:migrations:migrate
   ```
3. **إنشاء نموذج (`AbstractType`) ومتحكم (`AbstractController`):**
   - `php bin/console make:form CoursType Cours`
   - `php bin/console make:controller CoursController`
   - في الـ Controller تأكد من: `$form->handleRequest($req)`, `if ($form->isSubmitted() && $form->isValid())`, ثم `$em->persist($cours); $em->flush();`.
4. **قالب Twig و الأمان:**
   - ورّث من `base.html.twig` واستعمل `{{ path('cours_show', {id: c.id}) }}`.
   - أضف `#[IsGranted('ROLE_USER')]` و أنشئ `CoursVoter` لمنع تعديل الدرس من غير صاحبه.
