# 05 — DevOps Avancé (Docker, Ansible, Jenkins + SonarQube, Prometheus + Grafana)

> **المادة / Module** : `s2-devops-avance`  
> **المراجع الأصلية** : `4GI-ehei/S2/Devpos Avancée/TP/` (`TP_Docker`, `TP_Ansible`, `Jenkins`, `monitoring-grafana+prometheus`)

---

## 🗺️ خريطة الأعمال التطبيقية / Correspondance avec les 4 TPs DevOps
1. **Docker & Docker Compose** (`TP_Docker (2).pdf`) -> `01-Docker-Compose/` (`Dockerfile`, `docker-compose.yml`).
2. **Ansible & Vault** (`TP_Ansible (2).pdf`) -> `02-Ansible-Playbooks/` (`inventory.ini`, `playbook.yml`).
3. **Jenkins CI/CD & SonarQube** (`Jenkins (1) (1).pdf`) -> `03-Jenkins-Pipelines/` (`Jenkinsfile`).
4. **Monitoring Prometheus + Node Exporter + Grafana** (`monitoring-grafana+prometheus (1).docx`) -> `04-Prometheus-Grafana/` (`prometheus.yml`).

---

## ✅ قائمة التحقق / Checklist
- [ ] التحقق من طبقات الصورة عبر `docker history` وربط `volume` دائم لـ MySQL
- [ ] اختبار اتصال Ansible عبر `ansible all -i inventory.ini -m ping` وتشفير الأسرار بـ `ansible-vault`
- [ ] إضافة `jenkins` لمجموعة `docker` (`sudo usermod -aG docker jenkins`) وحفظ `sonar-token` كـ Secret Text
- [ ] تفعيل `Node_Exporter` (منفذ `9100`) وربط Prometheus بلوحة Grafana (منفذ `3000`, Dashboard `14513`)
