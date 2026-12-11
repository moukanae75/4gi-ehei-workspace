using Microsoft.AspNetCore.Mvc.Filters;

namespace mymvcapp.Filters;

public class LogFilter : ActionFilterAttribute
{
    public override void OnActionExecuted(ActionExecutedContext context)
    {
        var date = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss");
        var user = context.HttpContext.Session.GetString("login") ?? "Anonymous";
        var controllerName = context.RouteData.Values["controller"]?.ToString() ?? "Unknown";
        var actionName = context.RouteData.Values["action"]?.ToString() ?? "Unknown";

        var line = $"{date} - {user} - {controllerName} - {actionName}{Environment.NewLine}";
        File.AppendAllText("logs.txt", line);
    }
}
