# 📘 Examen Pratique DevOps — `team-todo-list` (Maven + JUnit 5 + Git Flow)

> **نص الامتحان الأصلي:** [`Examen pratique DevOps.pdf`](../../../../4GI-ehei/S1/Usine%20logicielle(Outils%20Devops)/exam/Examen%20pratique%20DevOps.pdf)  
> **المستودع العام على GitLab:** https://gitlab.com/moukanae75/team-todo-list  
> **نسخة الكود هنا (بدون `.git` لتجنب تعارض المستودعات):** [`team-todo-list/`](./team-todo-list/)

---

## 1. القواعد الإقصائية (`Règles éliminatoires`) التي احترمناها
1. **عمل فردي** كامل بكتابة الكود والأوامر يدوياً.
2. **الاستضافة على GitLab** (وليس GitHub).
3. **مستودع عام (`Public`)** — **ملاحظة مهمة واجهناها:** في GitLab كان خيار `Public` مقفلاً في البداية لأن المشروع كان يُنشأ داخل `Private Group` (`moukana75-group`)؛ والحل كان تغيير `Project URL` إلى الحساب الشخصي (`moukanae75`) لفتح خيار `Public`.
4. **احترام `Git Flow` بالحرف** عبر الفروع (`main`, `develop`, `feature/*`, `release/1.0.0`), الـ Merge Requests، والـ Tag **`v1.0.0`**.

---

## 2. بنية المشروع (`Maven` + `Java 17` + `JUnit 5`)
- **[`pom.xml`](./team-todo-list/pom.xml)**:
  - `GAV`: `ma.ehei:team-todo-list:1.0-SNAPSHOT` (`packaging: jar`).
  - `<properties>`: `maven.compiler.release = 17` و `project.build.sourceEncoding = UTF-8`.
  - `<dependencies>`: `org.junit.jupiter:junit-jupiter:5.11.4` بـ `<scope>test</scope>`.
  - `<build><plugins>`: `maven-compiler-plugin (3.13.0)` و `maven-surefire-plugin (3.5.2)` لدعم JUnit 5.
- **[`.gitignore`](./team-todo-list/.gitignore)**: استثناء `target/`, `.idea/`, `*.iml`, `.vscode/`.
- **الكود الرئيسي (`src/main/java/ma/ehei/`)**:
  - [`Task.java`](./team-todo-list/src/main/java/ma/ehei/Task.java): يمثّل مهمة بـ `private int id` و `private String message` مع Constructor وGetters/Setters.
  - [`ToDoList.java`](./team-todo-list/src/main/java/ma/ehei/ToDoList.java): يدير `List<Task>` مع عدّاد تلقائي `nextId = 1` والدوال الأربع (`addTask`, `getTasks`, `updateTask`, `removeTask`).
- **الاختبارات (`src/test/java/ma/ehei/`)**:
  - [`ToDoListTest.java`](./team-todo-list/src/test/java/ma/ehei/ToDoListTest.java): 4 اختبارات `@Test` مع `@BeforeEach` لضمان عزل الاختبارات (`Test Isolation`).

---

## 3. الشرح التفصيلي الكامل لجميع خطوات وأوامر `Git` و `Git Flow`

### المرحلة 0: المراحل الأربع التي يمر بها الملف في Git
```text
Working Directory (مجلدك المحلي)
       │  ← git add .
       ▼
Staging Area (منطقة التجهيز)
       │  ← git commit -m "..."
       ▼
Local Repository (مجلد .git المخفي على حاسوبك)
       │  ← git push -u origin <branch>
       ▼
Remote Repository (خادم GitLab)
```
*(إعدادات الهوية `user.name` و `user.email` موروثة تلقائياً من الإعداد العام `git config --global` في حاسوبك.)*

---

### المرحلة 1: التهيئة (`Initialisation`) — إنشاء `main` ثم `develop`
```powershell
# 1. التحقق من صحة pom.xml قبل أول Commit
mvn validate

# 2. تهيئة مستودع Git مع فرض اسم الفرع الأول main (وليس master)
git init -b main

# 3. تجهيز الملفات (.gitignore و pom.xml)
# ملاحظة: Git لا يتتبع مجلدات src/ الفارغة حتى نضع فيها أول ملف .java
git add .

# 4. أول Commit بالرسالة المطلوبة في الامتحان بالحرف
git commit -m "Initialisation du projet"

# 5. ربط المستودع المحلي بـ GitLab تحت الاسم المستعار origin
git remote add origin https://gitlab.com/moukanae75/team-todo-list.git
# (إذا أخطأت في الرابط لاحقاً نعدّله بـ set-url وليس add:)
# git remote set-url origin https://gitlab.com/moukanae75/team-todo-list.git

# 6. دفع main (-u يربط الفرع المحلي بالبعيد للتسهيل لاحقاً)
git push -u origin main

# 7. إنشاء فرع develop انطلاقاً من main ودفعه إلى GitLab
git checkout -b develop
git push -u origin develop
```

---

### المرحلة 2: التطوير (`Développement`) — 3 فروع `feature/*` من `develop` + Merge Requests

> **قاعدة ذهبية في `Git Flow`:** كل فرع `feature/*` هو **فرع واحد** ببادئة تنظيمية `feature/`، ويُنشأ دائماً وأنت واقف على **`develop`** (بعد `git pull origin develop`)، ويُدمج عبر **Merge Request** نحو **`develop`** (وليس `main`!).

#### Lot 1 — `addTask` و `getTasks`
```powershell
git checkout develop
git checkout -b feature/add-get-tasks
# كتابة Task.java و ToDoList.java ثم التحقق:
mvn compile

git add .
git commit -m "Ajout et récupération des tâches"
git push -u origin feature/add-get-tasks
```
- على GitLab: فتح **Merge Request** من `feature/add-get-tasks` ← إلى **`develop`** ← الضغط على **Merge**.
- ثم تحديث `develop` محلياً لجلب الـ Merge Commit من السيرفر:
```powershell
git checkout develop
git pull origin develop
```

#### Lot 2 — `updateTask` و `removeTask`
```powershell
git checkout -b feature/update-remove-tasks
# إضافة updateTask(int id, String newTask) و removeTask(int id) في ToDoList.java:
mvn compile

git add .
git commit -m "Modification et suppression des tâches"
git push -u origin feature/update-remove-tasks
```
- على GitLab: فتح **Merge Request** نحو **`develop`** ← **Merge**.
- ثم تحديث `develop` محلياً:
```powershell
git checkout develop
git pull origin develop
```

#### Lot 3 — الاختبارات الوحدوية بـ `JUnit 5`
```powershell
git checkout -b feature/unit-tests
# كتابة ToDoListTest.java داخل src/test/java/ma/ehei/ (نفس package ma.ehei;)
mvn test   # التحقق من: Tests run: 4, Failures: 0, Errors: 0

git add .
git commit -m "Ajout des tests unitaires"
git push -u origin feature/unit-tests
```
- على GitLab: فتح **Merge Request** نحو **`develop`** ← **Merge**.
- ثم تحديث `develop` محلياً:
```powershell
git checkout develop
git pull origin develop
```

> **ملاحظة حول اختفاء فروع `feature/*` في GitLab:** بعد الضغط على Merge، يكون خيار `Delete source branch` مفعّلاً افتراضياً لتنظيف الفروع المنتهية؛ لكن جميع الـ Commits وعقد الدمج والـ Merge Requests تبقى محفوظة للأبد في `Code -> Repository graph` وفي `Merge requests -> Merged`.

---

### المرحلة 3: التسليم (`Livraison`) — `release/1.0.0` + دمج في `main` و `develop` + Tag `v1.0.0`
```powershell
# 1. إنشاء فرع release/1.0.0 انطلاقاً من develop
git checkout develop
git checkout -b release/1.0.0

# 2. التحقق النهائي من نجاح جميع اختبارات JUnit 5
mvn test

# 3. دفع فرع release/1.0.0 إلى GitLab
git push -u origin release/1.0.0

# 4. دمج release/1.0.0 في main مع --no-ff لإظهار Merge Commit واضح في الشجرة
git checkout main
git merge --no-ff release/1.0.0 -m "Merge branch 'release/1.0.0' into main"
git push origin main

# 5. إنشاء الـ Tag الرسمي v1.0.0 على main ودفعه صراحةً (الـ Tags لا تُرفع تلقائياً بـ git push)
git tag -a v1.0.0 -m "Version 1.0.0"
git push origin v1.0.0

# 6. دمج release/1.0.0 أيضاً في develop (يطبع Already up to date إذا لم نضف تعديلاً على release)
git checkout develop
git merge --no-ff release/1.0.0 -m "Merge branch 'release/1.0.0' into develop"
git push origin develop
```

---

## 4. شجرة Git Flow النهائية (`git log --graph --oneline --all --decorate`)
```text
*   a75ea33 (tag: v1.0.0, origin/main, main) Merge branch 'release/1.0.0' into main
|\
| *   e56cbf7 (HEAD -> develop, origin/release/1.0.0, origin/develop, release/1.0.0) Merge branch 'feature/unit-tests' into 'develop'
| |\
| | * 0a76757 (origin/feature/unit-tests, feature/unit-tests) Ajout des tests unitaires
| |/
| *   8e29f1e Merge branch 'feature/update-remove-tasks' into 'develop'
| |\
| | * 7f066c2 (origin/feature/update-remove-tasks, feature/update-remove-tasks) Modification et suppression des tâches
| |/
| *   56b9ff4 Merge branch 'feature/add-get-tasks' into 'develop'
|/|
| * 734797d (origin/feature/add-get-tasks, feature/add-get-tasks) Ajout et récupération des tâches
|/
* 4574636 Initialisation du projet
```

---

## 5. أخطاء تعليمية واجهناها وصلّحناها أثناء العمل (مهمة للمراجعة!)
1. **قفل `Public` في GitLab:** بسبب الإنشاء داخل `Private Group` ← الحل اختيار الحساب الشخصي.
2. **`git remote add` بدل `set-url`:** عندما يكون `origin` موجوداً مسبقاً، نستخدم `git remote set-url origin <URL>`.
3. **`id = this.id;` المعكوسة في الـ Constructor:** تمرّ بسلام في `Compile Time` وتترك الكائن `0/null` في `Runtime` ← الصحيح دائماً `this.id = id;`.
4. **حساسية الأحرف (`removetask` / `geTasks`):** Java حساسة لحالة الأحرف (`removeTask`, `getTasks`).
5. **الفرق بين `index (0)` و `id (1)`:** أول مهمة في القائمة لها `get(0)` لكن `getId() == 1`.
6. **خطأ `import main.java.ma.ehei.ToDoList;`:** مجلد `src/main/java` لا يدخل في اسم الـ `package`؛ والملفان في نفس `package ma.ehei;` فلا حاجة للـ `import`.
