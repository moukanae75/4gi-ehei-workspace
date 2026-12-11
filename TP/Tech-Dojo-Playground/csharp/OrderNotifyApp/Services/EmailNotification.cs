namespace OrderNotifyApp.Services;

public class EmailNotification : BaseNotification 
{
    public override string Send(string message) => $"EMAIL -> {FormatMessage(message)}";
}