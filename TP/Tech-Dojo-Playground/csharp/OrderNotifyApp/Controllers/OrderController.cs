using Microsoft.AspNetCore.Mvc;
using OrderNotifyApp.Models;
using OrderNotifyApp.Services;

namespace OrderNotifyApp.Controllers;

public class OrderController : Controller
{
    private readonly IRepository<Order> _repo;
    private readonly INotification _notification;

    public OrderController(IRepository<Order> repo, INotification notification)
    {
        _repo = repo;
        _notification = notification;
    }

    [HttpGet]
    public IActionResult Index()
    {
        return View(_repo.GetAll());
    }

    [HttpPost]
    public IActionResult Create(string product, decimal price)
    {
        if (!string.IsNullOrWhiteSpace(product))
        {
            var order = new Order
            {
                Id = _repo.GetAll().Count + 1,
                Product = product.Trim(),
                Price = price
            };

            _repo.Add(order);
            TempData["Notif"] = _notification.Send($"Nouvelle commande #{order.Id}: {order.Product} ({order.Price} DH)");
        }

        return RedirectToAction("Index");
    }
}
