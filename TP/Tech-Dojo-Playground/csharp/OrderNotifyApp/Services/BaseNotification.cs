namespace OrderNotifyApp.Services;

public abstract class BaseNotification : INotification  {

    protected string FormatMessage(string message) =>$"[{DateTime.Now:HH:mm:ss}] {message}"; 

    public abstract string Send(string message);

}