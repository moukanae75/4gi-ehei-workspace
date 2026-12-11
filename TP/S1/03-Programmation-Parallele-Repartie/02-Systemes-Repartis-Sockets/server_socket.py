"""Serveur Socket TCP — 4GI EHEI (Pr. Berraajaa).

Séquence TCP : socket() -> bind() -> listen() -> accept() -> recv/send -> close()
Exécution : python server_socket.py (puis lancer client_socket.py dans un autre terminal)
"""
import socket
import threading

HOST = "127.0.0.1"
PORT = 6000


def handle_client(conn: socket.socket, addr: tuple) -> None:
    with conn:
        data = conn.recv(1024).decode("utf-8")
        print(f"[Serveur] Reçu de {addr}: {data}")
        # TODO: Implémenter la logique serveur (ex: Pierre-Feuille-Ciseaux ou calcul 2^n + 2^m)
        reply = f"Bien reçu: {data}"
        conn.sendall(reply.encode("utf-8"))


def main() -> None:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        srv.bind((HOST, PORT))
        srv.listen(5)
        print(f"[Serveur TCP] En écoute sur {HOST}:{PORT}...")
        while True:
            conn, addr = srv.accept()
            # Multithread pour servir plusieurs clients simultanément
            threading.Thread(target=handle_client, args=(conn, addr), daemon=True).start()


if __name__ == "__main__":
    main()
