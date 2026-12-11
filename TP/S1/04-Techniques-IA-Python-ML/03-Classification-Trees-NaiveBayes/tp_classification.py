"""Classification ID3 (Entropie/Gain) & Naive Bayes — 4GI EHEI (Pr. Chehabi).

Exécution : python tp_classification.py
"""
import math


def entropy(class_counts: list[int]) -> float:
    total = sum(class_counts)
    if total == 0:
        return 0.0
    return -sum((c / total) * math.log2(c / total) for c in class_counts if c > 0)


def information_gain(parent_counts: list[int], children_counts: list[list[int]]) -> float:
    """ID3 : Gain(S, A) = E(S) - sum((|Sv| / |S|) * E(Sv))."""
    total = sum(parent_counts)
    e_parent = entropy(parent_counts)
    weighted_e = sum((sum(ch) / total) * entropy(ch) for ch in children_counts)
    return e_parent - weighted_e


if __name__ == "__main__":
    # Exemple du cours ID3 (14 observations : 7 Oui, 7 Non)
    print(f"E(7+, 7-) = {entropy([7, 7]):.3f}")
    # Attribut Âge : <18 (3+,0-), 18-35 (3+,4-), >35 (1+,3-)
    gain_age = information_gain([7, 7], [[3, 0], [3, 4], [1, 3]])
    print(f"Gain(S, Âge) = {gain_age:.3f}")
    # TODO 1: Calculer Gain(S, Ensoleillement) sur le tableau Jouer (9 Oui, 5 Non)
    # TODO 2: Implémenter un mini-filtre Spam/Ham avec CountVectorizer + MultinomialNB (TP7)
