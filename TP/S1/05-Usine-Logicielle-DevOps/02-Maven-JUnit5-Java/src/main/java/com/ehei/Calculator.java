package com.ehei;

/**
 * Service métier de démonstration pour TDD & JUnit 5 (Pr. Haddouti).
 */
public class Calculator {

    public int add(int a, int b) {
        return a + b;
    }

    /**
     * Calcule la TVA (20% pour le Maroc).
     * RG001 : Le montant doit être strictement positif (> 0), sinon lever IllegalArgumentException.
     */
    public double calculTva(String pays, double montant) {
        if (montant <= 0) {
            throw new IllegalArgumentException("Le montant doit être strictement positif");
        }
        // TODO: Supporter d'autres taux selon le pays
        if ("Maroc".equalsIgnoreCase(pays)) {
            return montant * 0.20;
        }
        return montant * 0.15;
    }
}
