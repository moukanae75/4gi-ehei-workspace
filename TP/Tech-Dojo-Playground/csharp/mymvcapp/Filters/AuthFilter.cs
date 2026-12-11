using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace mymvcapp.Filters;

public class AuthFilter : ActionFilterAttribute {
    public override void OnActionExecuting(ActionExecutingContext context) {
        if(context.HttpContext.Session.GetString("login") == null) {
            context.Result = new RedirectToActionResult("login","Users",null);
        }
    }
}