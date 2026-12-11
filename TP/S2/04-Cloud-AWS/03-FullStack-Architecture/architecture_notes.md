# Architecture Full-Stack AWS (TP_FullStack_CloudFront_S3_ECS_RDS_Lambda)

## Flux Global à Compléter & Vérifier

```text
Utilisateur -> CloudFront (CDN) -> S3 Bucket (Frontend React statique)
            -> Application Load Balancer (ALB) -> ECS Fargate (Microservices Python / ECR)
                                                      |---> Amazon RDS PostgreSQL (Private Subnet)
                                                      |---> S3 Bucket Uploads (via IAM Task Role)
                                                               |---> Event PutObject -> AWS Lambda (Python)
```

## TODO d'Architecture
1. **Frontend (S3 + CloudFront)** : Expliquer pourquoi le bucket S3 reste privé avec OAC (Origin Access Control) derrière CloudFront.
2. **Backend (ECS Fargate + ALB)** : Lister les avantages de Fargate par rapport à EC2 pour la gestion des conteneurs.
3. **IAM Task Role** : Justifier pourquoi la tâche ECS utilise un IAM Role plutôt que des variables `AWS_ACCESS_KEY_ID`.
4. **Lambda Event-Driven** : Écrire le handler Python lisant `event["Records"][0]["s3"]["object"]["key"]`.
