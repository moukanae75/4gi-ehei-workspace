using System.Diagnostics;
using OrderNotifyApp.Models;
using OrderNotifyApp.Services;


var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddSingleton<IRepository<Order>,MemoryRepository<Order>>();
builder.Services.AddScoped<INotification,SmsNotification>();
builder.Services.AddControllersWithViews();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();

app.UseRouting();

app.UseAuthorization();

app.Use(async (context, next) =>
{
    var sw = Stopwatch.StartNew();
    await next(); // يمرّر الطلب للكنترولر ثم يعود هنا بعد انتهائه!
    sw.Stop();
    Console.WriteLine($"[Pipeline] {context.Request.Method} {context.Request.Path} -> {sw.ElapsedMilliseconds} ms");
});

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
