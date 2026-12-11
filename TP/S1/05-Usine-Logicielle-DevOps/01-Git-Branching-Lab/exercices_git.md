# 🌿 Lab Git & Git Flow (تمارين امتحانات Pr. Haddouti)

## التمرين 1 — محاكاة فخ التعديل المزدوج (`Staging Area`)
1. أنشئ مجلداً تجريبياً وشغّل `git init`.
2. أنشئ `Main.java` وتحقق بـ `git status` أنه في حالة **`Untracked`**.
3. نفّذ `git add Main.java` ثم عدّل `Main.java` دون إعادة `git add`.
4. نفّذ `git status`: ستلاحظ ظهوره **في آنٍ واحد (Simultanément)** في `Changes to be committed` (`Staged`) و `Changes not staged` (`Unstaged`)!

## التمرين 2 — Graph de Commits (امتحان 2024-2025 و 2025-2026)
- المطلوب على فرع `develop`:
  - `c1`: تعديل `1.txt` و `commit`
  - `c2`: إنشاء فرع `exam` انطلاقاً من `develop` وإنشاء `a.txt` و `commit`
  - `c3`: العودة لـ `develop` ودمج `exam` داخل `develop` ثم `git push`
- اكتب الأوامر وتدرّب عليها محلياً.
