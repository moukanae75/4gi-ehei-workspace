"""Client Socket TCP — 4GI EHEI (Pr. Berraajaa).

Exécution : python client_socket.py
"""
import socket

HOST = "127.0.0.1"
PORT = 6000


def main() -> None:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as cli:
        cli.connect((HOST, PORT))
        # TODO: Demander à l'utilisateur son choix ("pierre", "feuille", "ciseaux") ou un message
        msg = "Bonjour c'est le Client 4GI"
        cli.sendall(msg.encode("utf-8"))
        resp = cli.recv(1024).decode("utf-8")
        print(f"[Client] Réponse serveur : {resp}")


if __name__ == "__main__":
    main()
