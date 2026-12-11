# Starter Dockerfile (TP_Docker)
FROM python:3.13-slim

WORKDIR /app

# TODO 1 : Copier requirements.txt puis installer les dépendances avant le code (optimisation du cache)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# TODO 2 : Copier le code source et exposer le port 8000
COPY . .
EXPOSE 8000

# TODO 3 : Définir la commande de démarrage de l'application
CMD ["python", "app.py"]
