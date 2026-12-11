namespace OrderNotifyApp.Services;

public class MemoryRepository<T> : IRepository<T>
{
    private readonly List<T> _items = new List<T>();

    public void Add(T item) => _items.Add(item);
    public List<T> GetAll()=>_items;
}