using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace mymvcapp.Filters;

public class ThemeFilter : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        var theme = context.HttpContext.Request.Cookies["theme"] ?? "light";
        if (context.Controller is Controller controller)
        {
            controller.ViewBag.Theme = theme;
        }
    }
}
