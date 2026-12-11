# 06 — Big Data & Data Mining (Data Warehouse, Spark, Kafka & KDD)

> **المادة / Module** : `s2-bigdata-dm` — الأستاذ عماد الدين بنقداد (M. Imad-Eddine BENKOUDAD)  
> **المراجع الأصلية** : `4GI-ehei/S2/Bigdata&Data Mining/` (`bigdata et datamining v1.pptx`, `Cours-Data-Mining.pdf`, `Liste TP Big Data.docx`, `Sujets mini projet.docx`)

---

## 🗺️ خريطة الأعمال التطبيقية والمشاريع / TPs & Mini-Projets du Cours
وفق ملف **`Liste TP Big Data.docx`**, تتوزع الأعمال التطبيقية على 5 محاور:
1. **Introduction à Spark**: إعداد Spark وتشغيل مهام باستخدام **RDDs** و**DataFrames**.
2. **Big Data dans le Cloud**: نشر عناقيد Spark سحابية وتحليل البيانات.
3. **Introduction à Apache Kafka**: إنشاء **Producers** و**Consumers** لتدفقات الأحداث بالزمن الحقيقي.
4. **Préparation des Données (Data Mining)**: المعالجة المسبقة و**Feature Engineering** (RapidMiner / Knime / Python).
5. **Techniques de Data Mining dans le Cloud**: التصنيف، الانحدار، التجميع (**Clustering**)، وقواعد الارتباط (**Apriori**).

### أمثلة المشاريع المصغرة (`Sujets mini projet.docx`):
- تحليل مشاعر التغريدات آنياً (Sentiment Analysis)
- كشف الشذوذ في بيانات IoT أو سجلات الأمن السيبراني (Cybersecurity Logs)
- كشف تسرب العملاء (Churn Detection) وتحليل سلال الشراء (Market Basket Analysis)

---

## 📂 محتوى المجلد / Contenu
- `01-Spark-MapReduce-Lab/mapreduce_wordcount.py` : سكربت Python قابل للتنفيذ يحاكي آلية **Map -> Shuffle/Group -> Reduce** (أسلوب Spark RDD) مع مهام `TODO`.
