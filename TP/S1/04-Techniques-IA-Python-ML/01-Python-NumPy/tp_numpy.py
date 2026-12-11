"""TP1 & TP2 Python / NumPy — 4GI EHEI (Pr. Chehabi).

Exécution : python tp_numpy.py
"""
import math


def somme_carres_impairs(n: int) -> int:
    """TP1 Ex1 : S = 1^2 + 3^2 + ... + (2n - 1)^2."""
    # TODO 1: Retourner la somme des carrés des n premiers nombres impairs
    return sum((2 * i - 1) ** 2 for i in range(1, n + 1))


def test_numpy_or_fallback() -> None:
    try:
        import numpy as np
    except ImportError:
        print("NumPy non installé — exécution avec fallback Python pur.")
        v1 = [2, 3, 4]
        v2 = [1, 0, -1]
        dot = sum(a * b for a, b in zip(v1, v2))
        norm_v1 = math.sqrt(sum(a * a for a in v1))
        print(f"Dot(v1, v2) = {dot}, Norme(v1) = {norm_v1:.3f}")
        return

    # TP2 Ex1 & Ex2 avec NumPy
    v1 = np.array([2, 3, 4])
    v2 = np.array([1, 0, -1])
    print("v1 + v2 =", v1 + v2)
    print("Produit scalaire =", np.dot(v1, v2))
    print("Produit vectoriel =", np.cross(v1, v2))
    # TODO 2: Normaliser v = np.array([4, -3, 1]) et calculer np.argmax(v1) et v1[::-1]


if __name__ == "__main__":
    print("S(4) =", somme_carres_impairs(4))
    test_numpy_or_fallback()
