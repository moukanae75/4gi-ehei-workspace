using Microsoft.AspNetCore.Mvc;

namespace mymvcapp.Controllers;

public class UsersController : Controller
{
    [HttpGet]
    public IActionResult Login()
    {
        return View();
    }

    [HttpPost]
    public IActionResult Login(string login, string password)
    {
        if (login == "admin" && password == "1234")
        {
            HttpContext.Session.SetString("login", login);
            return RedirectToAction("Index", "Todo");
        }

        ViewBag.Error = "Login ou mot de passe incorrect (essayez : admin / 1234).";
        return View();
    }

    public IActionResult Logout()
    {
        HttpContext.Session.Clear();
        return RedirectToAction("Login", "Users");
    }

    public IActionResult ChangeTheme(string theme)
    {
        var chosen = theme == "dark" ? "dark" : "light";
        Response.Cookies.Append("theme", chosen, new CookieOptions
        {
            Expires = DateTimeOffset.UtcNow.AddDays(30)
        });
        return RedirectToAction("Index", "Todo");
    }
}
