# 🚀 QCM الشامل والاحترافي: Usine Logicielle & Outils DevOps
## 🎓 مدرسة الدراسات العليا للهندسة بوجدة (EHEI) - 4ème Année Génie Informatique (4GI)
### 👨‍🏫 إعداد خاص متوافق 100% مع دروس وامتحانات الأستاذ حادوتي (Pr. HADDOUTI)

---

> [!NOTE]
> هذا الاختبار مُصمم بطريقة بيداغوجية تفاعلية وإبداعية لتغطية كافة فقرات المقرر:
> 1. **Gestion des Dépendances & Build avec Maven** (الأسئلة 1 - 5)
> 2. **Testing & TDD avec JUnit 5 (Jupiter)** (الأسئلة 6 - 10)
> 3. **Gestion de Version avec Git** (الأسئلة 11 - 15)
> 4. **Intégration Continue (CI/CD) & Usine Logicielle** (الأسئلة 16 - 18)
> 5. **Conteneurisation avec Docker** (الأسئلة 19 - 20)
>
> 💡 تجد في نهاية كل سؤال: **الإجابة الصحيحة**، **الشرح العميق والمبسط**، و**فخ الامتحان (Le Piège de l'Examen)** الذي يتكرر دائماً في مواضيع الامتحانات!

---

## 📦 المحور الأول: Maven & Gestion des Dépendances

### السؤال 1: التبعيات التعدية ومشاكل التضارب (Dépendances Transitivités)
**Dans un projet logiciel moderne géré par Maven, qu'appelle-t-on une « dépendance transitive » et quel problème d'architecture peut-elle engendrer ?**

- [ ] **A)** Une dépendance réseau temporaire qui n'est active que lors du téléchargement initial.
- [x] **B)** Une bibliothèque requise indirectement par l'une de vos dépendances directes, pouvant provoquer le problème du diamant (conflits de versions).
- [ ] **C)** Une dépendance qui change aléatoirement de version à chaque exécution de `mvn compile`.
- [ ] **D)** Une dépendance interne compilée uniquement par la machine virtuelle Java.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> عندما تضيف مكتبة مباشرة في مشروعك (Direct Dependency مثل `A`)، قد تحتاج هذه المكتبة بدورها إلى مكتبات أخرى لتعمل (مثل `B` و `C`). يقوم Maven تلقائياً بجلب `B` و `C` دون أن تضطر لكتابتها بنفسك؛ وهذا ما يسمى **التبعية التعدية (Transitive Dependency)**.
> 
> ⚠️ **فخ الامتحان (Le Piège):** 
> الخطر الأكبر هو **مشكلة الماسة (Diamond Dependency Conflict)**: إذا كان مشروعك يحتاج مكتبة X التي تعتمد على `log4j v1.2`، ومكتبة Y التي تعتمد على `log4j v2.17`، فماذا سيفعل Maven؟ يقوم Maven بحل النزاع عبر مبدأ **Nearest Definition** (الأقرب في شجرة التبعيات)، مما قد يؤدي في بعض الأحيان إلى أخطاء `NoSuchMethodError` وقت التشغيل إذا تم اختيار نسخة قديمة!

---

### السؤال 2: الهوية الفريدة للمشروع (Coordonnées GAV dans pom.xml)
**Dans le fichier central de Maven (`pom.xml`), que représentent exactement les coordonnées GAV ?**

- [ ] **A)** `groupId` est le nom du fichier JAR généré, `artifactId` est la date de compilation, `version` est le numéro de série.
- [x] **B)** `groupId` identifie l'organisation ou domaine inversé (ex: `ma.ehei.gi4`), `artifactId` identifie le module/projet, et `version` indique l'itération du livrable.
- [ ] **C)** `groupId` est le nom de la base de données, `artifactId` est le serveur web, et `version` est la version de Java.
- [ ] **D)** Les coordonnées GAV ne sont obligatoires que si le projet utilise Spring Boot.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> ملف `pom.xml` (Project Object Model) هو قلب أي مشروع Maven. يمثل الـ **GAV** بصمة الإصبع الفريدة للمشروع في العالم أجمع:
> - `groupId`: يتبع صيغة أسماء النطاقات المعكوسة للدلالة على الجهة المالكة (مثل `ma.ehei.gi4` أو `org.apache.commons`).
> - `artifactId`: اسم المشروع أو الوحدة (مثل `tp-maven` أو `commons-lang3`).
> - `version`: رقم الإصدار (مثل `1.0-SNAPSHOT` للتطوير، أو `2.11.0` للإصدارات النهائية المستقرة Releases).

---

### السؤال 3: مستودعات ميفن وتدفق البحث (Maven Repositories)
**Lors de la phase de résolution des dépendances, où Maven recherche-t-il les bibliothèques en premier lieu, et où sont-elles stockées sur votre machine ?**

- [ ] **A)** Il interroge directement Maven Central et supprime les fichiers dès la fin de la compilation.
- [x] **B)** Il vérifie d'abord le Dépôt Local situé dans `~/.m2/repository` ; s'il ne les trouve pas, il les télécharge depuis le Dépôt Central ou Distant.
- [ ] **C)** Il les cherche obligatoirement dans le dossier `target/classes` de votre projet.
- [ ] **D)** Il fait une recherche sur Google et télécharge le code source brut.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> يتبع Maven تسلسلاً ثلاثياً ذكياً لتوفير الوقت والإنترنت:
> 1. **Local Repository (`~/.m2/repository`)**: كاش محلي على جهازك، إذا وُجدت فيه المكتبة تُستخدم فوراً.
> 2. **Central Repository (Maven Central)**: المستودع العالمي العام الرسمي لـ Apache Maven.
> 3. **Remote Repositories Privés (Nexus, Artifactory)**: مستودعات خاصة بالشركات لمشاركة الـ Artifacts الداخلية غير المتاحة للعامة.

---

### السؤال 4: نطاقات التبعيات (Les Scopes Maven) - 🌟 سؤال امتحاني مكرر!
**Dans un projet JEE / Web, pourquoi la dépendance de l'API Servlet doit-elle avoir le scope `provided`, alors que la dépendance de test JUnit est en scope `test` ?**

- [ ] **A)** Parce que `provided` signifie que la dépendance sera téléchargée par le client dans son navigateur.
- [x] **B)** Parce que `provided` rend la bibliothèque disponible pour la compilation et les tests, mais NE L'EMBARQUE PAS dans le package final (WAR/JAR) car elle est déjà fournie par le serveur (ex: Tomcat/WildFly).
- [ ] **C)** Parce que `provided` est identique à `compile`, c'est juste un synonyme sans impact sur le packaging.
- [ ] **D)** Parce que JUnit doit obligatoirement être présent dans le WAR déployé en production.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي (جدول الذهب للـ Scopes):**
> | Scope | Compilation | Tests | Exécution (Runtime) | Embarqué dans le JAR/WAR final ? | مثال شهير |
> | :--- | :---: | :---: | :---: | :---: | :--- |
> | **`compile`** (Défaut) | ✅ نعم | ✅ نعم | ✅ نعم | ✅ **نعم** | `commons-lang3`, `gson` |
> | **`provided`** | ✅ نعم | ✅ نعم | ❌ لا (Fourni) | ❌ **لا يُحزم** | `servlet-api`, `lombok` |
> | **`runtime`** | ❌ لا | ✅ نعم | ✅ نعم | ✅ **نعم** | `mysql-connector-java` |
> | **`test`** | ❌ لا (فقط `src/test`) | ✅ نعم | ❌ لا | ❌ **لا يُحزم** | `junit-jupiter`, `mockito` |
>
> ⚠️ **فخ الامتحان:** إذا سألك الأستاذ: "ماذا يحدث لو جعلت Servlet API في نطاق `compile`؟"
> الجواب: سيحدث تضارب خطير في الكلاسات (ClassCastException أو ClassLoader conflicts) لأن Tomcat يحتوي على نسخته الخاصة وسيقوم مشروعك بتحميل نسخته أيضاً!

---

### السؤال 5: دورة الحياة وتخطي الاختبارات (Maven Lifecycle & -DskipTests) - 🌟 سؤال الامتحان الرسمي!
**Si vous lancez la commande `mvn package -DskipTests` et que le build échoue durant la phase `package`, quelles phases se sont terminées AVEC SUCCÈS avant cet échec ?**

- [x] **A)** `validate`, `compile`, et `test-compile`.
- [ ] **B)** `compile` et `test` seulement.
- [ ] **C)** Aucune phase car le flag `-DskipTests` annule toute l'exécution.
- [ ] **D)** `validate`, `compile`, `test-compile`, `test`, et `install`.

> 🎯 **الإجابة الصحيحة: A**
> 
> 🔍 **الشرح البيداغوجي:**
> دورة حياة Maven (Default Lifecycle) تسير بترتيب صارم لا يتغير أبداً:
> 1. `validate`
> 2. `compile` (يكومبيلي `src/main/java`)
> 3. `test-compile` (يكومبيلي `src/test/java`)
> 4. `test` (يشغل الاختبارات)
> 5. `package` (يجمع الـ JAR أو الـ WAR)
> 6. `install` (يضع الـ JAR في `~/.m2`)
> 7. `deploy` (يرفعه للسيرفر البعيد)
> 
> ⚠️ **فخ الامتحان الأكبر للأستاذ حدوتي (2024 و 2025):**
> - الخيار `-DskipTests`: **يقوم بتجميع كود التست (`test-compile`)** للتأكد من خلوه من أخطاء السنتاكس، ولكنه **يتخطى فقط مرحلة تشغيل التست (`test`)**!
> - لذلك قبل الوصول إلى `package` المتعثرة، تكون المراحل الثلاث الأولى: `validate` و `compile` و `test-compile` قد مرت بنجاح تام!
> - أما لو كان هناك خطأ تجميعي (Compilation error) في ملف تست داخل `src/main/java` (كما جاء في امتحان 2025)، فسيفشل المشروع في مرحلة `compile` فوراً!

---

## 🧪 المحور الثاني: JUnit 5 & TDD (Testing & Assertions)

### السؤال 6: مصطلحات الجودة والعيوب (Anomalie vs Régression)
**Quelle est la différence fondamentale entre une « Anomalie » (Bug) ordinaire et une « Régression » ?**

- [ ] **A)** Une anomalie concerne le code Java, alors qu'une régression concerne uniquement la base de données.
- [x] **B)** Une régression est une anomalie qui réapparaît ou détruit un comportement qui fonctionnait auparavant suite à une modification ou un ajout de code.
- [ ] **C)** Une régression est un bug intentionnellement introduit par le développeur pour tester les clients.
- [ ] **D)** Il n'y a aucune différence, ce sont deux termes totalement équivalents.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> - **Anomalie (Bug):** أي سلوك غير مطابق لدفتر التحملات (Spécifications).
> - **Régression:** أسوأ كابوس للمبرمج؛ أن تقوم بإصلاح زر في الموقع، فيتعطل نظام الدفع الذي كان يعمل منذ سنة! هنا نقول حدثت "Régression".
> - **TNR (Tests Non Régressifs):** مجموعة اختبارات آلية تُشغَّل دورياً لضمان عدم حدوث أي تراجع في الوظائف القديمة بعد أي تعديل جديد.

---

### السؤال 7: تصنيفات الاختبارات (Modes & Niveaux de Test)
**Tester une méthode métier en inspectant les structures de contrôle (`if`, `switch`, boucles) et en mesurant la couverture de code (Code Coverage) correspond à :**

- [ ] **A)** Un Test Fonctionnel en mode Boîte Noire.
- [x] **B)** Un Test Unitaire (TU) en mode Boîte Blanche.
- [ ] **C)** Un Test de Charge en mode Boîte Grise.
- [ ] **D)** Un Test d'Acceptation Utilisateur (UAT).

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> - **Boîte Blanche (White Box):** الاختبار مع رؤية الكود البرمجي ومنطقه الداخلي بالكامل.
> - **Boîte Noire (Black Box):** الاختبار من الخارج كالمستخدم العادي (مدخلات ومخرجات فقط دون معرفة كيف بُرمجت).
> - **Boîte Grise:** وضعية هجينة (معرفة جزئية بالمعمارية كقاعدة البيانات دون رؤية خوارزميات الدوال).
> - بما أننا نختبر دالة واحدة مع فحص مساراتها البرمجية، فهو بالضرورة **Test Unitaire en Boîte Blanche**.

---

### السؤال 8: لغز تتبع تنفيذ JUnit 5 (Tracing Puzzle) - 🌟 سؤال امتحان 2025-2026 الحرفي!
**Quel sera le résultat affiché sur la console lors de l'exécution de la classe de test suivante ?**

```java
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

public class AppTest {
    @AfterEach
    void tearDown() {
        System.out.print("M");
    }

    @Test
    void testMethod() {
        System.out.print("U");
        assertEquals("abc", "ABC"); // Échec de l'assertion !
        System.out.print("E");
    }

    @BeforeEach
    void setUp() {
        System.out.print("R");
    }
}
```

- [ ] **A)** `RUEM`
- [ ] **B)** `MUER`
- [x] **C)** `RUM`
- [ ] **D)** `MUR`

> 🎯 **الإجابة الصحيحة: C (النتيجة: RUM)**
> 
> 🔍 **الشرح البيداغوجي (تحليل مسار التنفيذ خطوة بخطوة):**
> 1. يبدأ JUnit بالدالة التي تحمل وسم `@BeforeEach` أولاً (حتى لو كانت مكتوبة في أسفل الملف، فالترتيب في الكود لا يهم بل التسميات التوضيحية Annotations هي التي تحكم). تطبع الحرف **`R`**.
> 2. ينتقل إلى دالة الاختبار `@Test` ويطبع الحرف **`U`**.
> 3. في السطر الموالي: `assertEquals("abc", "ABC")` يقارن بين سلسلتين غير متطابقتين، فيفشل الاختبار ويطلق استثناء `AssertionFailedError` فوراً!
> 4. بسبب الاستثناء، يتوقف تنفيذ دالة التست فوراً، وبالتالي **لا يُطبع الحرف `E` أبداً**!
> 5. **القاعدة الذهبية في JUnit:** ميثود `@AfterEach` تُنفَّذ دائماً وأبداً (Garantie de nettoyage) حتى لو فشل الاختبار أو انفجر باستثناء! لذلك تُنفذ وتطبع **`M`**.
> 6. النتيجة المطبوعة مجتمعة هي: **`RUM`**!

---

### السؤال 9: فحص الاستثناءات في JUnit 5 (Gestion des Exceptions)
**Dans le TP du cours (règle `RG004`), si l'on tente d'ajouter un produit avec un prix négatif, le service doit lever `IllegalArgumentException`. Quelle est l'assertion JUnit 5 appropriée ?**

- [ ] **A)** `assertException(IllegalArgumentException.class, service.ajouterProduit(p));`
- [x] **B)** `assertThrows(IllegalArgumentException.class, () -> service.ajouterProduit(p));`
- [ ] **C)** `@Test(expected = IllegalArgumentException.class)`
- [ ] **D)** `assertTrue(service.ajouterProduit(p) == Exception.class);`

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> في الجيل الجديد JUnit 5 (Jupiter)، تم التخلي عن خاصية `expected` التابعة لـ JUnit 4 واستبدالها بالدالة القوية `assertThrows()`.
> تأخذ هذه الدالة وسيطين:
> 1. نوع الاستثناء المتوقع: `IllegalArgumentException.class`.
> 2. تعبير Lambda يمثل الكود الذي سيُشغَّل: `() -> service.ajouterProduit(p)`.
> إذا رُمي الاستثناء المطلوب ينجح الاختبار، وإذا لم يُرمَ أو رُمي استثناء آخر يفشل الاختبار!

---

### السؤال 10: حلقة التطوير الموجه بالاختبارات (Le Cycle TDD)
**Quelle est la chronologie stricte des étapes de la méthode TDD (Test Driven Development) ?**

- [ ] **A)** Développer le code complet -> Écrire les tests -> Réparer les erreurs.
- [x] **B)** Rédiger un test unitaire qui échoue (RED) -> Écrire le code minimal pour faire passer le test (GREEN) -> Refactoriser et nettoyer le code (REFACTOR).
- [ ] **C)** Rédiger la documentation -> Déployer en production -> Écrire les tests.
- [ ] **D)** Générer le code avec Maven -> Exécuter SonarQube -> Écrire le test unitaire.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> شعار TDD المشهور عالمياً هو **Red - Green - Refactor**:
> 1. **RED:** اكتب التست أولاً قبل وجود الكود الفعلي وشاهده يفشل (للتأكد من أنه يختبر المطلب الصحيح).
> 2. **GREEN:** اكتب أقل قدر ممكن من كود الجافا (The bare minimum) لجعل الاختبار ينجح ويتحول للون الأخضر.
> 3. **REFACTOR:** حسّن تصميم الكود، تخلص من التكرار، ونظف المتغيرات مع الاطمئنان التام بأن التست سيحميك من إفساد أي شيء.

---

## 🌿 المحور الثالث: Gestion de Version avec Git

### السؤال 11: حالات الملف في مستودع جيت (États des Fichiers Git)
**Lorsque vous créez un tout nouveau fichier `Calculateur.java` dans un répertoire sous Git, quel est son statut exact avant d'exécuter la moindre commande ?**

- [ ] **A)** `Tracked / Staged`
- [ ] **B)** `Tracked / Unstaged`
- [x] **C)** `Untracked` (غير متتبع)
- [ ] **D)** `Committed`

> 🎯 **الإجابة الصحيحة: C**
> 
> 🔍 **الشرح البيداغوجي:**
> يمر الملف في Git عبر 3 حالات رئيسية:
> 1. **Untracked:** ملف يراه نظام التشغيل لكن Git يتجاهله تماماً ولا يسجل تاريخه.
> 2. **Tracked / Staged (Index):** ملف تم تجهيزه عبر أمر `git add` ليُدرج في اللقطة القادمة.
> 3. **Committed:** ملف تم تخليده وحفظ نسخته رسمياً في قاعدة بيانات Git المحلية عبر `git commit`.

---

### السؤال 12: فخ التعديل بعد التجهيز (Double Modification & Staging Area) - 🌟 سؤال امتحان 2025!
**Vous avez ajouté le fichier `Main.java` à la zone de stage via `git add Main.java`. Quelques minutes après, vous le modifiez à nouveau dans votre IDE sans relancer `git add`. Quelle affirmation est vraie ?**

- [ ] **A)** Le fichier redevient Untracked et quitte la zone de stage.
- [x] **B)** Le fichier est simultanément à l'état Staged et Unstaged ; le prochain `git commit` n'enregistrera que la première version (au moment du `git add`).
- [ ] **C)** Le commit enregistrera automatiquement la deuxième modification sans besoin de `git add`.
- [ ] **D)** Git bloque la commande commit en affichant une erreur fatale.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> هذا من أكثر الأسئلة عبقرية في امتحانات الأستاذ حدوتي!
> منطقة الـ Staging Area في Git لا تسجل أسماء الملفات فقط، بل تأخذ **نسخة محتوى (Snapshot)** للملف في تلك اللحظة بالذات.
> إذا عدلت على الملف بعدها:
> - النسخة الأولى القديمة تظل في الـ **Staged**.
> - التعديل الجديد يظهر في الـ **Unstaged / Modified**.
> إذا كتبت `git commit -m "msg"`، فإن Git سيرسل النسخة التي كانت في الـ Stage فقط ويهمل تعديلك الأخير حتى تعمل له `git add` من جديد!

---

### السؤال 13: المسار المعياري لحفظ ومشاركة التعديلات (Git Workflow)
**Quelle est la suite d'actions rigoureuse pour enregistrer et partager une modification apportée à `Service.java` avec le reste de l'équipe ?**

- [ ] **A)** `git commit -m "..."` ثم `git push`
- [x] **B)** `git add Service.java` ثم `git commit -m "..."` ثم `git push`
- [ ] **C)** `git push` ثم `git commit -m "..."` ثم `git add Service.java`
- [ ] **D)** `git add Service.java` ثم `git push` مباشرة

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> تدفق العمل في Git ثابت:
> 1. التعديل في **Working Directory**.
> 2. النقل إلى **Staging Area (Index)** عبر: `git add`.
> 3. الحفظ في المستودع المحلي **Local Repository** عبر: `git commit -m`.
> 4. الإرسال للمستودع السحابي البعيد **Remote Repository (GitHub/GitLab)** عبر: `git push`.

---

### السؤال 14: قواعد دمج الفروع (Git Merge & Branches) - 🌟 سؤال امتحان EHEI!
**Pour fusionner les modifications de la branche `feature-auth` DANS la branche `develop`, quelles commandes devez-vous lancer ?**

- [ ] **A)** Rester sur `feature-auth` et lancer `git merge develop`.
- [x] **B)** Se positionner sur `develop` (`git switch develop` ou `git checkout develop`), puis lancer `git merge feature-auth`.
- [ ] **C)** Lancer `git rebase` depuis une branche tierce sans changer de branche.
- [ ] **D)** Supprimer la branche `develop` et renommer `feature-auth`.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> قاعدة الدمج الذهبية في Git: **"عليك أن تقف دائماً على الفرع الذي يريد استقبال التغييرات"**!
> تريد دمج A في B؟
> 1. اذهب أولاً إلى B: `git checkout B` (أو `git switch B`).
> 2. اسحب التغييرات من A: `git merge A`.

---

### السؤال 15: أفضل الممارسات في جيت (Bonnes Pratiques Git)
**Laquelle des propositions suivantes représente une MAUVAISE PRATIQUE (Anti-pattern) dans un projet logiciel d'équipe ?**

- [ ] **A)** Rédiger des messages de commit clairs avec la convention Conventional Commits (ex: `feat:`, `fix:`).
- [ ] **B)** Utiliser le fichier `.gitignore` pour exclure le dossier `target/` et les métadonnées de l'IDE (`.idea/`).
- [x] **C)** Commiter et pousser des fichiers binaires lourds compilés (`.jar`, `.war`, `.class`) ainsi que les identifiants de base de données en clair.
- [ ] **D)** Créer des branches dédiées pour chaque fonctionnalité (Feature Branching).

> 🎯 **الإجابة الصحيحة: C**
> 
> 🔍 **الشرح البيداغوجي:**
> - يُمنع منعاً باتاً رفع الملفات الناتجة عن البناء (`target/`, `.jar`, `.class`) على Git، لأن هذه الملفات يُعاد إنتاجها بواسطة Maven وتضخم حجم المستودع بشكل غير مبرر.
> - رفع كلمات المرور (Credentials / Passwords) يمثل خطراً أمنياً جسيماً يعرض المشروع للاختراق.

---

## 🏭 المحور الرابع: Usine Logicielle & Intégration Continue (CI/CD)

### السؤال 16: مفهوم المصنع البرمجي (Usine Logicielle / Software Factory)
**Qu'est-ce qu'une « Usine Logicielle » (Software Factory) dans l'écosystème du génie logiciel moderne ?**

- [ ] **A)** Une manufacture avec des robots physiques pour fabriquer des ordinateurs.
- [x] **B)** Une chaîne d'outils logicielle intégrée et automatisée qui prend en charge le code source depuis son écriture jusqu'à son déploiement en production, en passant par le build, les tests et l'analyse de qualité.
- [ ] **C)** Un plugin Maven permettant d'écrire du code à la place du développeur.
- [ ] **D)** Un serveur de base de données NoSQL distribué.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> تماماً كما في مصانع السيارات؛ يدخل الفولاذ من طرف وتخرج سيارة جاهزة من الطرف الآخر. في **المصنع البرمجي (Usine Logicielle)**:
> يدخل الكود البرمجي (Git) ⬅️ يتم تجميعه وحل تبعياته (Maven) ⬅️ يتم اختباره وحدوياً (JUnit 5) ⬅️ يُفحص نقاء الكود أمنياً ومعمارياً (SonarQube) ⬅️ يُحزم في حاوية (Docker) ⬅️ يُنشر تلقائياً للمستخدم (Kubernetes/Cloud).

---

### السؤال 17: أهداف ومنافع التكامل المستمر (Avantages de la CI) - 🌟 سؤال مقالي في الامتحانات!
**Quel est l'objectif premier de la mise en place d'une démarche d'Intégration Continue (CI) ?**

- [ ] **A)** Éviter d'avoir à tester le logiciel avant de le livrer.
- [x] **B)** Détecter les erreurs, régressions et conflits d'intégration au plus tôt (Fail Fast) en validant automatiquement chaque commit par un build et des tests unitaires.
- [ ] **C)** Remplacer Git par un serveur de partage de fichiers FTP.
- [ ] **D)** Interdire aux développeurs d'ajouter de nouvelles dépendances.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> في السابق، كان المطورون يدمجون أعمالهم مرة كل عدة أشهر فتحدث كوارث التضارب ("Integration Hell").
> مع الـ CI (Continuous Integration): كل مطور يدمج كوده عدة مرات في اليوم، وفي كل مرة يشتغل خادم CI (مثل Jenkins أو GitLab CI أو GitHub Actions) ليقوم ببناء المشروع وتشغيل كافة الـ TU تلقائياً. إذا كُسر التست، يُنبه الفريق في غضون دقائق!

---

### السؤال 18: دور خطوط الأنابيب (Pipeline d'Intégration Continue) - 🌟 سؤال امتحان EHEI!
**Quel est le rôle exact d'une « Pipeline » d'intégration continue et comment s'articule son exécution ?**

- [x] **A)** Décrire et exécuter séquentiellement ou en parallèle les étapes de validation du projet (Checkout -> Build -> Test -> Quality -> Package), généralement déclenchée par des événements (Webhooks / Git Push).
- [ ] **B)** Câbler physiquement les serveurs de tests au routeur principal.
- [ ] **C)** Servir de pilote d'affichage graphique pour l'application.
- [ ] **D)** Générer des fausses données pour remplir la mémoire du serveur.

> 🎯 **الإجابة الصحيحة: A**
> 
> 🔍 **الشرح البيداغوجي:**
> الـ Pipeline هي السيناريو الأوتوماتيكي المعرّف غالباً في ملف (مثل `Jenkinsfile` أو `.gitlab-ci.yml`). تتكون من مراحل متسلسلة (Stages)، وإذا فشلت أي مرحلة (مثلاً رسب اختبار JUnit)، تتوقف الـ Pipeline فوراً وترسل إشعاراً بالفشل، مما يمنع تمرير كود معطوب إلى المراحل اللاحقة.

---

## 🐳 المحور الخامس: Conteneurisation avec Docker

### السؤال 19: الصورة مقابل الحاوية (Image Docker vs Conteneur Docker)
**Quelle analogie de la programmation orientée objet décrit le mieux la relation entre une « Image Docker » et un « Conteneur Docker » ?**

- [ ] **A)** L'image est une variable locale et le conteneur est une interface.
- [x] **B)** L'image est l'équivalent d'une « Classe » (modèle statique, immuable en lecture seule), alors que le conteneur est l'équivalent d'un « Objet » (instance vivante et exécutable en mémoire).
- [ ] **C)** L'image est le résultat d'un bug et le conteneur est la solution.
- [ ] **D)** Les deux termes désignent rigoureusement la même entité sans aucune distinction.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> - **Image Docker:** ملف قالبي ثابت يحتوي على نظام التشغيل المصغر، بيئة الجافا (JRE)، ومكتبات المشروع و ملف الـ JAR.
> - **Conteneur Docker:** عملية تشغيل معزولة (Processus isolé) منشأة انطلاقاً من تلك الصورة. يمكنك تشغيل 10 حاويات متطابقة في نفس الوقت انطلاقاً من صورة واحدة!

---

### السؤال 20: مشاركة واستدامة البيانات (Docker Volumes & Data Sharing) - 🌟 سؤال امتحان EHEI!
**Comment peut-on partager un dossier ou des fichiers de données entre la machine hôte et un conteneur Docker en cours d'exécution ?**

- [ ] **A)** C'est strictement impossible car la conteneurisation interdit tout échange de fichiers avec l'hôte.
- [x] **B)** En montant un Volume Docker ou un Bind-Mount via l'argument `-v /chemin/machine/hote:/chemin/dans/conteneur`.
- [ ] **C)** Tous les disques de la machine hôte sont partagés par défaut sans aucun paramétrage.
- [ ] **D)** En compressant le dossier en ZIP et en l'injectant dans la RAM du processeur.

> 🎯 **الإجابة الصحيحة: B**
> 
> 🔍 **الشرح البيداغوجي:**
> الحاويات بطبيعتها **زائلة (Stateless / Ephemeral)**: إذا أوقفت الحاوية أو حذفتها، ستضيع أي ملفات كُتبت داخلها!
> لحل هذه المشكلة ولمشاركة الكود أو قواعد البيانات (مثل MySQL Data)، نستخدم **الـ Volumes**:
> ```bash
> docker run -d -p 8080:8080 -v /mon/projet/data:/var/app/data mon-application:1.0
> ```
> بهذه الطريقة، أي تعديل على الملفات في جهازك ينعكس فوراً داخل الحاوية والعكس صحيح!

---

## 📊 ورقة الإجابات السريعة (Feuille d'Auto-évaluation)

| رقم السؤال | المحور التعليمي | الإجابة الصحيحة |
| :---: | :--- | :---: |
| **Q01** | Maven - Dépendances Transitivités & Conflits | **B** |
| **Q02** | Maven - Coordonnées GAV & pom.xml | **B** |
| **Q03** | Maven - Repositories (Local / Central / Remote) | **B** |
| **Q04** | Maven - Scopes (provided vs runtime vs test) | **B** |
| **Q05** | Maven - Lifecycle Phases & -DskipTests | **A** |
| **Q06** | Testing - Terminologie (Anomalie vs Régression) | **B** |
| **Q07** | Testing - Modes (Boîte Blanche) & Niveaux (TU) | **B** |
| **Q08** | JUnit 5 - Code Execution Trace (Order & Exceptions) | **C (RUM)** |
| **Q09** | JUnit 5 - Gestion des Exceptions (assertThrows) | **B** |
| **Q10** | JUnit 5 - Démarche TDD (Red-Green-Refactor) | **B** |
| **Q11** | Git - Cycles de vie des fichiers (Untracked) | **C** |
| **Q12** | Git - Double modification et Staging Area | **B** |
| **Q13** | Git - Workflow (add -> commit -> push) | **B** |
| **Q14** | Git - Procédure de fusion de branches (merge) | **B** |
| **Q15** | Git - Bonnes pratiques vs Anti-patterns | **C** |
| **Q16** | Usine Logicielle - Définition et piliers DevOps | **B** |
| **Q17** | CI/CD - Objectifs et philosophie de l'Intégration Continue | **B** |
| **Q18** | CI/CD - Rôle et déclencheurs de la Pipeline | **A** |
| **Q19** | Docker - Image vs Conteneur | **B** |
| **Q20** | Docker - Volumes et partage de dossiers avec l'hôte | **B** |
