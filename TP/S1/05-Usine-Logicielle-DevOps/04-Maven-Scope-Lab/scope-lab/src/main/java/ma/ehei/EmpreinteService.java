package ma.ehei;

import org.apache.commons.codec.digest.DigestUtils;

public class EmpreinteService {
    public String calculer(String texte) {
        return DigestUtils.sha256Hex(texte);
    }
}
