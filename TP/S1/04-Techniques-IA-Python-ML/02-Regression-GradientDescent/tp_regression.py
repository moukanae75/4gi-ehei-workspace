"""TP4 & TP5 Régression & Descente de Gradient — 4GI EHEI (Pr. Chehabi).

Exécution : python tp_regression.py
"""
import math


def compute_mse(y_true: list[float], y_pred: list[float]) -> float:
    return sum((yt - yp) ** 2 for yt, yp in zip(y_true, y_pred)) / len(y_true)


def compute_mae(y_true: list[float], y_pred: list[float]) -> float:
    # TODO 1: Implémenter Mean Absolute Error (MAE)
    return sum(abs(yt - yp) for yt, yp in zip(y_true, y_pred)) / len(y_true)


def compute_r2(y_true: list[float], y_pred: list[float]) -> float:
    mean_y = sum(y_true) / len(y_true)
    ss_res = sum((yt - yp) ** 2 for yt, yp in zip(y_true, y_pred))
    ss_tot = sum((yt - mean_y) ** 2 for yt in y_true)
    return 1.0 - (ss_res / ss_tot)


def descente_gradient(X: list[float], y: list[float], lr: float = 0.01, n_iter: int = 1000) -> tuple[float, float]:
    """TP5 : Minimiser MSE pour y_pred = w * x + b."""
    w, b = 0.0, 0.0
    m = len(X)
    for _ in range(n_iter):
        # TODO 2: Calculer dw et db puis mettre à jour w et b
        preds = [w * x + b for x in X]
        dw = (2.0 / m) * sum((p - yi) * xi for p, xi, yi in zip(preds, X, y))
        db = (2.0 / m) * sum((p - yi) for p, yi in zip(preds, y))
        w -= lr * dw
        b -= lr * db
    return w, b


if __name__ == "__main__":
    # Jeu de test simple : y = 2x + 3
    X_data = [1.0, 2.0, 3.0, 4.0, 5.0]
    y_data = [5.0, 7.0, 9.0, 11.0, 13.0]
    w_opt, b_opt = descente_gradient(X_data, y_data, lr=0.02, n_iter=1500)
    preds = [w_opt * x + b_opt for x in X_data]
    print(f"w={w_opt:.3f}, b={b_opt:.3f}, MSE={compute_mse(y_data, preds):.6f}, R2={compute_r2(y_data, preds):.6f}")
    # TODO 3: Charger `Salary_dataset.csv` avec pandas et construire un Pipeline (PolynomialFeatures + StandardScaler + RidgeCV) comme dans DS1.pdf
