package com.ehei;

import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

public class CalculatorTest {

    private Calculator calc;

    @BeforeEach
    void setUp() {
        calc = new Calculator();
    }

    @Test
    void testAdd() {
        assertEquals(7, calc.add(3, 4));
    }

    @Test
    void testTvaMaroc() {
        // TODO 1: Vérifier que calculTva("Maroc", 100) retourne 20.0
        assertEquals(20.0, calc.calculTva("Maroc", 100), 0.001);
    }

    @Test
    void testMontantNegatifLeveException() {
        // TODO 2: Utiliser assertThrows pour vérifier IllegalArgumentException quand montant <= 0
        assertThrows(IllegalArgumentException.class, () -> calc.calculTva("Maroc", -10));
    }
}
