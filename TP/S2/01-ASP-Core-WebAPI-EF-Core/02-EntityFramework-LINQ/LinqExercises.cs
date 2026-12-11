using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Ehei.EfCore.Exercises;

// === Partie 1 : Modélisation Code First (Cours 13 & 14) ===
public class Filiere
{
    public int Id { get; set; }
    [Required, MaxLength(80)]
    public string Libelle { get; set; } = string.Empty;
    public ICollection<Etudiant> Etudiants { get; set; } = new List<Etudiant>();
}

public class Etudiant
{
    public int Id { get; set; }
    [Required, MaxLength(60)]
    public string Nom { get; set; } = string.Empty;
    public int Age { get; set; }
    public DateTime DateInscription { get; set; }

    // TODO 1 : Ajouter la relation One-to-Many (C4 : FK explicite FiliereId + Navigation Filiere)
    // TODO 2 : Ajouter une propriété [Timestamp] byte[] RowVersion pour la concurrence optimiste
}

// TODO 3 : Créer la classe porteuse LigneCommande (Commande <-> Produit avec int Quantite)
// en utilisant [PrimaryKey(nameof(CommandeId), nameof(ProduitId))]

// === Partie 2 : Requêtes LINQ to Entities (Cours 16) ===
public static class LinqPractice
{
    public static void RunQueries(DbContext db)
    {
        // TODO 4 : Récupérer la Filiere Id == 1 sans lever d'exception si absente (FirstOrDefault)

        // TODO 5 : Lister les étudiants d'âge > 20 avec leur Filière (Include),
        // en lecture seule optimisée (AsNoTracking), triés par Nom, page 2 (Skip 5, Take 5)

        // TODO 6 : Calculer la moyenne d'âge et le nombre de filières sans aucun étudiant
    }
}
