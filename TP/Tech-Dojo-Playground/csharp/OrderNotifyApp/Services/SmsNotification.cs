namespace OrderNotifyApp.Services;

public class SmsNotification : BaseNotification 
{
    public override string Send(string message) => $"SMS -> {FormatMessage(message)}";
}