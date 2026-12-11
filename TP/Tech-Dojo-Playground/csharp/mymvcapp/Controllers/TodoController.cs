using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using mymvcapp.Filters;
using mymvcapp.Models;

namespace mymvcapp.Controllers;

[AuthFilter]
[ThemeFilter]
[LogFilter]
public class TodoController : Controller
{
    private const string TodosSessionKey = "todos_list";

    private List<Todo> GetTodosFromSession()
    {
        var json = HttpContext.Session.GetString(TodosSessionKey);
        if (string.IsNullOrEmpty(json))
        {
            var initial = new List<Todo>
            {
                new Todo { Id = 1, Libelle = "Réviser ASP.NET Core Filters", Description = "Comprendre AuthFilter, ThemeFilter et LogFilter", DateLimite = DateTime.Today.AddDays(1), Statut = "En cours" },
                new Todo { Id = 2, Libelle = "Terminer Extension TP Todos", Description = "Éliminer la répétition du contrôle de session", DateLimite = DateTime.Today.AddDays(2), Statut = "À faire" }
            };
            SaveTodosToSession(initial);
            return initial;
        }
        return JsonSerializer.Deserialize<List<Todo>>(json) ?? new List<Todo>();
    }

    private void SaveTodosToSession(List<Todo> todos)
    {
        HttpContext.Session.SetString(TodosSessionKey, JsonSerializer.Serialize(todos));
    }

    // Action 1 : Liste des Todos
    public IActionResult Index()
    {
        ViewBag.UserLogin = HttpContext.Session.GetString("login");
        var todos = GetTodosFromSession();
        return View(todos);
    }

    // Action 2 : Formulaire d'ajout
    [HttpGet]
    public IActionResult Add()
    {
        return View(new Todo());
    }

    // Action 3 : Traitement de l'ajout
    [HttpPost]
    public IActionResult Add(Todo todo)
    {
        if (!ModelState.IsValid)
            return View(todo);

        var todos = GetTodosFromSession();
        todo.Id = todos.Count > 0 ? todos.Max(t => t.Id) + 1 : 1;
        todos.Add(todo);
        SaveTodosToSession(todos);

        return RedirectToAction("Index");
    }

    // Action 4 : Détails d'un Todo
    public IActionResult Details(int id)
    {
        var todo = GetTodosFromSession().FirstOrDefault(t => t.Id == id);
        if (todo == null) return NotFound();
        return View(todo);
    }

    // Action 5 : Formulaire de modification
    [HttpGet]
    public IActionResult Edit(int id)
    {
        var todo = GetTodosFromSession().FirstOrDefault(t => t.Id == id);
        if (todo == null) return NotFound();
        return View(todo);
    }

    // Action 6 : Traitement de la modification
    [HttpPost]
    public IActionResult Edit(Todo updated)
    {
        if (!ModelState.IsValid)
            return View(updated);

        var todos = GetTodosFromSession();
        var existing = todos.FirstOrDefault(t => t.Id == updated.Id);
        if (existing == null) return NotFound();

        existing.Libelle = updated.Libelle;
        existing.Description = updated.Description;
        existing.DateLimite = updated.DateLimite;
        existing.Statut = updated.Statut;
        SaveTodosToSession(todos);

        return RedirectToAction("Index");
    }

    // Action 7 : Suppression
    public IActionResult Delete(int id)
    {
        var todos = GetTodosFromSession();
        todos.RemoveAll(t => t.Id == id);
        SaveTodosToSession(todos);

        return RedirectToAction("Index");
    }
}
