using System.ComponentModel.DataAnnotations;
using todo_tp.Enums;

namespace todo_tp.ViewModels;

public class TodoAddVM {
    [Required(ErrorMessage="le Libelle est obligatoire")]
    public string? Libelle {get;set;}
    //[Required(ErrorMessage="la Description est obligatoire")]
    public string? Description {get;set;}
    [DataType(DataType.Date)]
    public DateTime DateLimite {get;set;}
    //[Required(ErrorMessage="tu doit choisire un parmie les status")]
    public State State {get; set;}
}