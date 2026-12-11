"""TP Threads & Synchronisation — 4GI EHEI (Pr. Berraajaa).

Exécution : python parallel_lab.py
"""
import threading
import time

counter = 0
lock = threading.Lock()


def worker_unsafe(n: int) -> None:
    global counter
    for _ in range(n):
        val = counter
        time.sleep(0)  # Simule un changement de contexte
        counter = val + 1


def worker_safe(n: int) -> None:
    global counter
    # TODO 1: Utiliser `with lock:` pour protéger l'accès concurrent à `counter`
    for _ in range(n):
        with lock:
            counter += 1


def main() -> None:
    global counter
    counter = 0
    threads = [threading.Thread(target=worker_safe, args=(1000,)) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    print(f"Compteur final attendu=4000, obtenu={counter}")
    # TODO 2: Comparer en appelant `worker_unsafe` sans Lock et observer la race condition.


if __name__ == "__main__":
    main()
