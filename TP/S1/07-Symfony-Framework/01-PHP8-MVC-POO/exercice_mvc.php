<?php
// TP PHP 8 POO & Mini Front-Controller MVC — 4GI EHEI (Pr. Khadiri)
// Exécution : php exercice_mvc.php

declare(strict_types=1);

class Produit
{
    public function __construct(
        public int $id,
        public string $libelle,
        public float $prix
    ) {}
}

class ProduitController
{
    /** @return Produit[] */
    public function index(): array
    {
        return [
            new Produit(1, 'Clavier Mécanique', 450.0),
            new Produit(2, 'Écran 27 pouces', 2100.0),
        ];
    }

    public function show(int $id): ?Produit
    {
        // TODO 1: Rechercher le produit par $id et le retourner (ou null)
        foreach ($this->index() as $p) {
            if ($p->id === $id) {
                return $p;
            }
        }
        return null;
    }
}

// TODO 2: Simuler un mini-routeur Front Controller lisant $uri = '/produits/1'
$controller = new ProduitController();
echo "Produit #1 : " . ($controller->show(1)?->libelle ?? 'Introuvable') . PHP_EOL;
