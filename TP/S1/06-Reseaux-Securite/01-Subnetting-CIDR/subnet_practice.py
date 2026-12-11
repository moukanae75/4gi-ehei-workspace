"""Drill Subnetting CIDR / VLSM — 4GI EHEI (Pr. Abad).

Exécution : python subnet_practice.py
"""
import ipaddress


def inspect_subnet(cidr: str) -> dict:
    net = ipaddress.IPv4Network(cidr, strict=False)
    hosts = list(net.hosts())
    return {
        "network": str(net.network_address),
        "netmask": str(net.netmask),
        "broadcast": str(net.broadcast_address),
        "usable_count": max(0, net.num_addresses - 2),
        "first_host": str(hosts[0]) if hosts else None,
        "last_host": str(hosts[-1]) if hosts else None,
    }


def vlsm_split(base_cidr: str, host_requirements: list[int]) -> list[str]:
    """TODO: Allouer des sous-réseaux VLSM en commençant par le plus grand besoin d'hôtes."""
    # Indice : trier host_requirements décroissant, trouver la plus petite puissance de 2 >= req + 2
    sorted_reqs = sorted(host_requirements, reverse=True)
    base = ipaddress.IPv4Network(base_cidr)
    allocated: list[str] = []
    cursor = int(base.network_address)
    for req in sorted_reqs:
        bits = (req + 2 - 1).bit_length()
        prefix = 32 - bits
        sub = ipaddress.IPv4Network((cursor, prefix))
        allocated.append(str(sub))
        cursor = int(sub.broadcast_address) + 1
    return allocated


if __name__ == "__main__":
    print("Analyse 192.168.10.0/26 ->", inspect_subnet("192.168.10.0/26"))
    # TODO: Tester le découpage VLSM de 192.168.50.0/24 pour [50, 25, 10] hôtes :
    print("VLSM [50, 25, 10] ->", vlsm_split("192.168.50.0/24", [50, 25, 10]))
