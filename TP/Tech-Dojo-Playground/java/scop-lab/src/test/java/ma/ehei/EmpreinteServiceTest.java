package ma.ehei;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class EmpreinteServiceTest {
    @Test
    void calculerSha256PourAbc() {
        EmpreinteService service = new EmpreinteService();
        assertEquals(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            service.calculer("abc")
        );
        assertEquals(
            "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
            service.calculer("123")
        );
    }
}
