package ma.ehei;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Application {
    public static void main(String[] args) throws SQLException {
        EmpreinteService service = new EmpreinteService();
        System.out.println(service.calculer("abc"));

        try (Connection conn = DriverManager.getConnection("jdbc:h2:mem:clients", "sa", "")) {
            System.out.println("Connexion OK");
        }
    }
}
