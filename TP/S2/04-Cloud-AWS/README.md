# 04 — Cloud Computing AWS (IAM, Billing, EC2, RDS & Full-Stack)

> **المادة / Module** : `s2-cloud-aws` — الأستاذ أيوب لبحار (LABHAR Ayoub)  
> **المراجع الأصلية** : `4GI-ehei/S2/Cloud AWS/cours/` و`4GI-ehei/S2/Cloud AWS/TP/` (الستة ملفات TP)

---

## 🗺️ خريطة الأعمال التطبيقية الستة / Correspondance avec les 6 TPs AWS
1. **`TP_Securite_Budget_BillingAlarm (Partie 1 & 2)`**: تفعيل MFA على Root، إنشاء IAM Admin، AWS Budgets (85%/100%)، وCloudWatch Billing Alarm (`EstimatedCharges` + SNS).
2. **`TP_IAM_Identites`**: إنشاء Users وGroups وRoles، كتابة Customer Managed Policies، وتطبيق **Permissions Boundaries**.
3. **`TP_EC2_Lancer_Configurer_Gerer_Instances`**: إطلاق EC2 Amazon Linux، تثبيت Apache، ضبط Security Groups مقابل NACL، وإضافة قرص EBS + Snapshot.
4. **`TP_RDS_Creer_Configurer_Gerer_Base_Donnees_sans_snapshot`**: إطلاق RDS MySQL في Private Subnets، الاتصال من EC2، والنسخ الاحتياطي.
5. **`TP_FullStack_CloudFront_S3_ECS_RDS_Lambda`**: بناء معمارية سحابية كاملة (React على S3+CloudFront + ECS Fargate مع ALB + RDS PostgreSQL + حدث S3 PutObject يشغل Lambda Python).

---

## 📂 محتوى المجلد / Contenu
- `01-IAM-Security-Billing/iam_policy_exercice.json` : تمرين كتابة سياسة IAM بـ Least Privilege وExplicit Deny.
- `02-EC2-RDS/aws_cli_checklist.md` : قائمة أوامر AWS CLI وخطوات التحقق من EC2 وRDS وBilling Alarm.
- `03-FullStack-Architecture/architecture_notes.md` : تصميم معمارية S3 + CloudFront + ECS Fargate + RDS + Lambda.
