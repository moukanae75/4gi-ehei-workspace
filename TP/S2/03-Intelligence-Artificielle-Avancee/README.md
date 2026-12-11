# 03 — Intelligence Artificielle Avancée (Arbres, Boosting, ACP & Deep Learning/CNN)

> **المادة / Module** : `s2-ia-avancee` — الأستاذ حمزة شهابي / الأستاذ محب  
> **المراجع الأصلية** : `4GI-ehei/S2/Intelligence artificielle/` (`coursComplet.pdf`, `AdaBoost.pdf`, `Gradient boosting tree cours.pdf`, `ACP (Beamer).pdf`, `DL partie 1.pdf`, `CNN (1).pdf`, `TP08.pdf`, `TP ACP (1).pdf`, `TP5 (1).pdf`)

---

## 🎯 أهداف التطبيق / Objectifs Pratiques
1. تطبيق أشجار القرار (**ID3 / CART**) وضبط `max_depth` ومنحنى Train/Test على بيانات Titanic (`TP08`).
2. مقارنة **Random Forest** مع **AdaBoost (Stumps)** و**Gradient Boosting (Résidus)**.
3. برمجة **ACP / PCA** مع `StandardScaler` وحساب التباين التراكمي ودائرة الارتباطات (`TP ACP`).
4. بناء شبكات **MLP** و**CNN** بـ Keras مع `Dropout` و`Conv2D` و`MaxPooling2D` (`TP5` و`TP6`).

---

## 📂 محتوى المجلد / Contenu
- `01-ACP-Ensemble-Learning/tp_acp_ensemble.py` : تمارين عملية لـ ACP وتجميع النماذج.
- `02-DeepLearning-CNN/tp_cnn_starter.py` : قالب بناء MLP وCNN وتدريب Dropout.

## ✅ قائمة التحقق / Checklist
- [ ] تقييس البيانات بـ `StandardScaler` قبل `PCA`
- [ ] تطبيق معيار كايزر ($\lambda > 1$) وحساب التباين التراكمي
- [ ] استخدام One-Hot Encoding مع `categorical_crossentropy` و`softmax`
- [ ] مقارنة عدد معاملات MLP مقابل CNN
