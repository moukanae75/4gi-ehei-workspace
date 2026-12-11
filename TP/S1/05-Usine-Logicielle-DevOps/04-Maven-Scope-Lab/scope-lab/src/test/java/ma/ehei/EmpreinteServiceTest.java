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
    }
}
