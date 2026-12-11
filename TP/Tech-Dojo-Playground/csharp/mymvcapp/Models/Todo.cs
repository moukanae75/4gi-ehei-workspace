using System.ComponentModel.DataAnnotations;

namespace mymvcapp.Models;

public class Todo
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Le libellé est obligatoire")]
    public string Libelle { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [DataType(DataType.Date)]
    public DateTime DateLimite { get; set; } = DateTime.Today.AddDays(1);

    public string Statut { get; set; } = "À faire"; // "À faire", "En cours", "Terminé"
}
