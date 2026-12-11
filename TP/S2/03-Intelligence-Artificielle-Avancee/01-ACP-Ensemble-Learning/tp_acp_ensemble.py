"""
TP Pratique — ACP (PCA) & Ensemble Learning (Random Forest / AdaBoost / GBDT)
Références : 4GI-ehei/S2/Intelligence artificielle/cours/ACP (Beamer).pdf, python_forets.pdf, AdaBoost.pdf
"""
import math


def standardisation_zscore(values: list[float]) -> list[float]:
    """TODO 1 : Implémenter StandardScaler à la main : (x - moyenne) / ecart_type"""
    mean = sum(values) / len(values)
    std = math.sqrt(sum((x - mean) ** 2 for x in values) / len(values))
    return [(x - mean) / std for x in values]


def adaboost_tree_weight(total_error: float, eps: float = 1e-10) -> float:
    """TODO 2 : Calculer le poids du vote d'un stump : 0.5 * ln((1 - err) / (err + eps))"""
    # TODO : Remplacer par la formule exacte du cours AdaBoost.pdf (slide 13)
    return 0.5 * math.log((1.0 - total_error) / (total_error + eps))


def run_sklearn_pipeline() -> None:
    """TODO 3 : Exécuter avec scikit-learn si installé (StandardScaler + PCA + RandomForest/GBDT)"""
    try:
        from sklearn.datasets import load_iris
        from sklearn.preprocessing import StandardScaler
        from sklearn.decomposition import PCA
        from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
        from sklearn.model_selection import train_test_split

        iris = load_iris()
        X_scaled = StandardScaler().fit_transform(iris.data)
        pca = PCA(n_components=2)
        X_pca = pca.fit_transform(X_scaled)
        print("Variance expliquée 2 composantes:", [round(v, 3) for v in pca.explained_variance_ratio_])

        X_tr, X_te, y_tr, y_te = train_test_split(X_pca, iris.target, test_size=0.2, random_state=42)
        rf = RandomForestClassifier(n_estimators=100, random_state=42).fit(X_tr, y_tr)
        gb = GradientBoostingClassifier(n_estimators=50, learning_rate=0.1, random_state=42).fit(X_tr, y_tr)
        print(f"RF accuracy={rf.score(X_te, y_te):.2f} | GBDT accuracy={gb.score(X_te, y_te):.2f}")
    except ImportError:
        print("scikit-learn non installé dans cet environnement ; fonctions pures testées ci-dessous.")


if __name__ == "__main__":
    print("Z-scores:", [round(v, 2) for v in standardisation_zscore([10, 20, 30, 40, 50])])
    print("AdaBoost alpha (err=0.2):", round(adaboost_tree_weight(0.2), 3))
    run_sklearn_pipeline()
