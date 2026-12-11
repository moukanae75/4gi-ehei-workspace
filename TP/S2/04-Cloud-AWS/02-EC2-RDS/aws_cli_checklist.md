# Checklist Pratique AWS CLI — Sécurité, EC2 & RDS

## 1. Sécurité & Billing (TP 1 & 2)
- [ ] Activer MFA sur le compte Root et créer un utilisateur IAM Administrateur.
- [ ] Créer un Budget mensuel (alerte à 85% et 100%).
- [ ] Activer Billing Alerts et créer une alarme CloudWatch sur `EstimatedCharges` dans `us-east-1` liée à un Topic SNS.
- [ ] Vérifier l'identité active :
```bash
aws sts get-caller-identity
```

## 2. EC2, Security Groups & EBS (TP 3)
- [ ] Créer un Security Group autorisant HTTP (80) depuis `0.0.0.0/0` et SSH (22) depuis votre IP uniquement.
- [ ] Vérifier que `Security Group` est **Stateful** (ALLOW uniquement) contrairement au `Network ACL` (**Stateless**, ALLOW + DENY).
- [ ] Monter un volume EBS supplémentaire sur Linux :
```bash
lsblk
sudo mkfs -t xfs /dev/xvdf
sudo mkdir -p /mnt/data && sudo mount /dev/xvdf /mnt/data
```

## 3. Amazon RDS & Nettoyage (TP 4)
- [ ] Déployer RDS dans un **Private Subnet** (DB Subnet Group >= 2 AZs).
- [ ] Autoriser le port `3306` dans le SG de RDS **uniquement** depuis le SG de l'instance EC2.
- [ ] Tester la distinction : **Multi-AZ** (Failover synchrone HA) vs **Read Replicas** (Scalabilité lecture asynchrone).
- [ ] **IMPORTANT** : Terminer EC2, supprimer RDS/ALB/NAT et détacher les volumes inutilisés après chaque TP pour préserver vos crédits Free Plan !
