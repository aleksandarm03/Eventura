using BibliotekaAPI.Models;
using BibliotekaAPI.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<BibliotekaDatabaseSettings>(
    builder.Configuration.GetSection("BibliotekaDatabaseSettings")
);

builder.Services.AddSingleton<KnjigeService>();

builder.WebHost.ConfigureKestrel(options =>
{
    options.ListenAnyIP(5000); // Sluša na svim interfejsima na portu 5000
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:8081").AllowAnyHeader().AllowAnyMethod();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseExceptionHandler(a => a.Run(async context =>
{
    var exceptionHandlerPathFeature = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerPathFeature>();
    var exception = exceptionHandlerPathFeature?.Error;

    await context.Response.WriteAsJsonAsync(new { error = exception?.Message, stackTrace = exception?.StackTrace });
}));

app.UseCors("AllowAll");

app.UseSwagger();
app.UseSwaggerUI();

app.UseRouting();
app.UseAuthorization();
app.MapControllers();


app.Run();