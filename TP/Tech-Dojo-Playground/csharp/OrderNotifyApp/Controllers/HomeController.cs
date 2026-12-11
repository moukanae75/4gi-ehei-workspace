using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using OrderNotifyApp.Models;

namespace OrderNotifyApp.Controllers;

public class HomeController : Controller
{
    private readonly ILogger<HomeController> _logger;

    Order order = new Order { Id = 1, Product = "pizza", Price = 3.5m };

    public HomeController(ILogger<HomeController> logger)
    {
        _logger = logger;
    }

    public IActionResult Index()
    {
        ViewBag.id = order.Id;
        ViewBag.product = order.Product;
        ViewBag.price = order.Price;
        return View();
    }

    public IActionResult Privacy()
    {
        
        return View();
    }

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
    }
}
