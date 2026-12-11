"""
TP Big Data — Simulation MapReduce / Spark RDD WordCount & Market Basket Support
Référence : 4GI-ehei/S2/Bigdata&Data Mining/TP/Liste TP Big Data.docx
Exécutable directement avec Python 3.13 (aucune dépendance externe requise).
"""
from collections import defaultdict


LOGS = [
    "INFO auth login_ok service=gateway",
    "ERROR db timeout service=orders",
    "INFO api get_products service=catalog",
    "ERROR api null_pointer service=orders",
    "WARN cache miss service=catalog",
    "ERROR db connection_refused service=orders",
]


def mapper(line: str) -> list[tuple[str, int]]:
    """Phase Map : transforme chaque ligne de log en paires (mot_clé, 1)."""
    tokens = line.split()
    level = tokens[0]
    service = [t.split("=")[1] for t in tokens if t.startswith("service=")][0]
    # TODO 1 : Émettre aussi une paire pour chaque service ou filtrer uniquement les ERROR
    return [(f"level:{level}", 1), (f"service:{service}", 1)]


def shuffle_and_reduce(mapped_items: list[tuple[str, int]]) -> dict[str, int]:
    """Phase Shuffle & Reduce : regroupe par clé et somme les occurrences."""
    grouped: dict[str, list[int]] = defaultdict(list)
    for key, val in mapped_items:
        grouped[key].append(val)

    # TODO 2 : Agréger les listes de chaque clé (équivalent reduceByKey(lambda a, b: a + b))
    return {k: sum(vals) for k, vals in sorted(grouped.items())}


def calculate_apriori_confidence(transactions: list[set[str]], item_a: str, item_b: str) -> tuple[float, float]:
    """TODO 3 : Calculer (Support(A U B), Confiance(A -> B)) pour le Data Mining."""
    n = len(transactions)
    both = sum(1 for t in transactions if item_a in t and item_b in t)
    only_a = sum(1 for t in transactions if item_a in t)
    sup = both / n if n else 0.0
    conf = both / only_a if only_a else 0.0
    return sup, conf


if __name__ == "__main__":
    mapped = []
    for line in LOGS:
        mapped.extend(mapper(line))
    reduced = shuffle_and_reduce(mapped)
    print("Résultat MapReduce :", reduced)

    paniers = [{"pain", "lait"}, {"pain", "lait", "beurre"}, {"pain", "cafe"}, {"lait", "beurre"}]
    s, c = calculate_apriori_confidence(paniers, "pain", "lait")
    print(f"Apriori pain->lait : Support={s:.2f}, Confiance={c:.2f}")
