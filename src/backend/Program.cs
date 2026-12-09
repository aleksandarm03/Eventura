using Eventura.API.Infrastructure;
using Eventura.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using MongoDB.Driver;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using DotNetEnv;
using Eventura.API.DTOs;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Models;
using Eventura.API.Services;
using Eventura.API.Hubs;
using System.Text.Json;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;

// Učitavanje .env fajla
DotNetEnv.Env.Load();



var builder = WebApplication.CreateBuilder(args);

// Dodavanje environment varijabli u konfiguraciju
builder.Configuration.AddEnvironmentVariables();

// Dodavanje SignalR
builder.Services.AddSignalR();

// Dodavanje servisa u DI container
builder.Services.AddControllers(options => options.Filters.Add<HidePromoCodesFilter>())
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.SuppressModelStateInvalidFilter = false;
    });

// Dodavanje validacije modela
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = false;
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(x => x.Value.Errors.Count > 0)
            .SelectMany(x => x.Value.Errors)
            .Select(x => x.ErrorMessage)
            .ToList();
        
        return new BadRequestObjectResult(new { message = string.Join(", ", errors) });
    };
});

// Dodavanje CORS podrške
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll",
        policy =>
        {
            policy.WithOrigins(
                      "http://softeng.pmf.kg.ac.rs:11023",
                      "http://localhost:3000",
                      "http://localhost:8081" // Expo web (mobilna aplikacija u browseru)
                  )
                  .AllowAnyMethod()
                  .AllowAnyHeader()
                  .AllowCredentials();
        });
});


var mongoSettings = builder.Configuration.GetSection("MongoDB");
var mongoClient = new MongoClient(mongoSettings["ConnectionString"]);
var database = mongoClient.GetDatabase(mongoSettings["DatabaseName"]);

builder.Services.AddSingleton(database);

builder.Services.AddScoped<EventService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    var timeService = provider.GetRequiredService<ITimeService>();
    var userService = provider.GetRequiredService<UserService>();
    return new EventService(db, timeService, userService);
});
builder.Services.AddScoped<ResourceService>();
builder.Services.AddScoped<UserService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    var transactionService = provider.GetRequiredService<TransactionService>();
    var gmailService = provider.GetRequiredService<GmailService>();
    var configuration = provider.GetRequiredService<IConfiguration>();
    return new UserService(db, transactionService, gmailService, configuration);
});
builder.Services.AddScoped<TicketService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    var signalRNotificationService = provider.GetRequiredService<SignalRNotificationService>();
    var notificationService = provider.GetRequiredService<NotificationService>();
    var qrTokenService = provider.GetRequiredService<QRTokenService>();
    return new TicketService(db, signalRNotificationService, notificationService, qrTokenService);
});
builder.Services.AddScoped<AuthService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    var configuration = provider.GetRequiredService<IConfiguration>();
    var gmailService = provider.GetRequiredService<GmailService>();
    return new AuthService(db, configuration, gmailService);
});
builder.Services.AddScoped<RatingService>();
builder.Services.AddScoped<GmailService>();
builder.Services.AddScoped<TransactionService>();
builder.Services.AddScoped<BraintreeService>();
builder.Services.AddSingleton<ITimeService, TimeService>();
builder.Services.AddScoped<CartService>();
builder.Services.AddScoped<CheckoutService>();
builder.Services.AddScoped<ResourceReservationService>();
builder.Services.AddScoped<PromoCodeService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    return new PromoCodeService(db);
});
builder.Services.AddSingleton<ImageProcessingService>();
builder.Services.AddSingleton<ImageScalingService>(sp => new ImageScalingService(
    sp.GetRequiredService<IMongoDatabase>(),
    sp.GetRequiredService<ITimeService>()
));
builder.Services.AddScoped<NotificationService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    var timeService = provider.GetRequiredService<ITimeService>();
    var signalRNotificationService = provider.GetRequiredService<SignalRNotificationService>();
    return new NotificationService(db, timeService, signalRNotificationService);
});
builder.Services.AddScoped<CustomIconService>(provider =>
{
    var db = provider.GetRequiredService<IMongoDatabase>();
    return new CustomIconService(db);
});
// SignalR servis
builder.Services.AddScoped<SignalRNotificationService>();
// QR token service
builder.Services.AddSingleton<QRTokenService>();


// Konfiguracija JWT autentifikacije
var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ClockSkew = TimeSpan.Zero // odmah ističe bez dodatnog kašnjenja
    };
    // SignalR preko WebSocket-a šalje token kroz query string
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            if (!string.IsNullOrEmpty(accessToken) && context.HttpContext.Request.Path.StartsWithSegments("/notificationHub"))
                context.Token = accessToken;
            return Task.CompletedTask;
        }
    };
});

// Sve rute traže prijavljenog korisnika, osim onih sa [AllowAnonymous]
builder.Services.AddAuthorization(options =>
{
    var policy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().RequireClaim("id").Build();
    options.DefaultPolicy = policy;
    options.FallbackPolicy = policy;
});


// Dodavanje Swagger-a za dokumentaciju
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Eventura API",
        Version = "v1",
        Description = "Web API dokumentacija za Eventura aplikaciju"
    });

    // Dodaj JWT autentifikaciju u Swagger
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Unesi JWT token ovako: Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                },
                Scheme = "oauth2",
                Name = "Bearer",
                In = ParameterLocation.Header,
            },
            new List<string>()
        }
    });

    // OVO JE DODATO: koristi puna imena tipova za schemaId
    options.CustomSchemaIds(type => type.FullName);
});

// Rate limiting konfiguracija
builder.Services.AddRateLimiter(options =>
{
    // Politika za upload zahteve: 20 zahteva u 1 minuti po IP adresi
    options.AddPolicy("Uploads", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown-ip",
            factory: ip => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 20,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }
        )
    );

    // Politika za skaliranje/snimke slika: 60 zahteva u 1 minuti po IP adresi
    options.AddPolicy("Images", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown-ip",
            factory: ip => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }
        )
    );
});
builder.WebHost.ConfigureKestrel(options =>
{
    options.ListenAnyIP(11022); // omogućava pristup sa telefona preko LAN IP adrese
});

var app = builder.Build();

// Middleware za razvojno okruženje – Swagger i Swagger UI
if (app.Environment.IsDevelopment() || app.Environment.IsEnvironment("Production"))
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Eventura API v1");
        options.RoutePrefix = ""; 
        // Broj porta na kojem se aplikacija pokreće zavisi od podešavanja u fajlu Properties/launchSettings.json.
        // Prilikom pokretanja aplikacije komandom dotnet run, u terminalu će se prikazati linija:
        // "Now listening on: https://localhost:5176"
        // Swagger UI (dokumentacija API-ja) će biti dostupan na toj adresi.
    });
}

//app.UseHttpsRedirection();////
app.UseCors("AllowAll");// ← mora biti pre MapControllers

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// Mapiranje SignalR hub-a
app.MapHub<NotificationHub>("/notificationHub");
// Mapiranje kontrolera (klasični pristup)
app.MapControllers();

app.Run();