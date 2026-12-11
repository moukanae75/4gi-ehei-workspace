package ma.ehei;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Application {
    public static void main(String[] args) throws SQLException {
        //System.out.println(org.h2.Driver.class.getName());
        EmpreinteService service = new EmpreinteService();
        System.out.println(service.calculer("abc"));
        System.out.println(service.calculer("123"));

        try (Connection conn = DriverManager.getConnection("jdbc:h2:mem:clients", "sa", "")) {
            System.out.println("Connexion OK");
        }
    }
}
