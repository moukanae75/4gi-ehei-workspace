using Microsoft.AspNetCore.Mvc;
using todo_tp.ViewModels;

namespace todo_tp.Controllers;



public class TodoController : Controller {
    public IActionResult Add() {
        return View();
    }
    [HttpPost]
    public IActionResult Add(TodoAddVM vm)
    {
        if (!ModelState.IsValid)
        {
            Console.WriteLine("is hear");

            return View(vm);
        }
        ViewBag.Libelle = vm.Libelle;

        return View("Show");
    }
}