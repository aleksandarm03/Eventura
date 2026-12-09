using System.Security.Claims;
using Eventura.API.DTOs;
using Eventura.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Eventura.API.Infrastructure
{
    /// <summary>Zajednička pravila pristupa: ko sme da vidi ili menja koji podatak.</summary>
    public static class Access
    {
        public const string Admin = "SUPER_ADMIN";

        public static string UserId(this ClaimsPrincipal user) => user.FindFirst("id")?.Value ?? string.Empty;

        public static bool IsAdmin(this ClaimsPrincipal user) => user.IsInRole(Admin);

        public static bool IsSelf(this ClaimsPrincipal user, string? userId) =>
            user.IsAdmin() || (!string.IsNullOrEmpty(userId) && user.UserId() == userId);

        public static async Task<bool> OwnsEventAsync(IMongoDatabase db, ClaimsPrincipal principal, string? eventId)
        {
            if (principal.IsAdmin()) return true;
            var userId = principal.UserId();
            if (!ObjectId.TryParse(userId, out _) || !ObjectId.TryParse(eventId, out _)) return false;

            var ev = await db.GetCollection<Event>("Events").Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev == null) return false;
            if (ev.OrganizatorId == userId) return true;

            var user = await db.GetCollection<User>("Users").Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user?.KreiraniEventovi?.Contains(ev.Id) == true;
        }

        internal static string? RequestValue(this ActionExecutingContext context, string name) =>
            context.RouteData.Values.TryGetValue(name, out var route)
                ? route?.ToString()
                : context.HttpContext.Request.Query[name].FirstOrDefault();

        public static ObjectResult Forbidden() =>
            new ObjectResult(new { message = "Nemate dozvolu za ovu akciju." }) { StatusCode = 403 };
    }

    /// <summary>Parametar (ruta ili query) mora biti ID prijavljenog korisnika.</summary>
    [AttributeUsage(AttributeTargets.Method)]
    public sealed class SelfOnlyAttribute : ActionFilterAttribute
    {
        private readonly string _parameter;
        public SelfOnlyAttribute(string parameter = "userId") => _parameter = parameter;

        public override void OnActionExecuting(ActionExecutingContext context)
        {
            if (!context.HttpContext.User.IsSelf(context.RequestValue(_parameter)))
                context.Result = Access.Forbidden();
        }
    }

    /// <summary>
    /// Samo organizator događaja. Ako je zadat selfParameter, dozvoljen je i korisnik na koga se zahtev odnosi
    /// (npr. dobavljač koji otkazuje svoju prijavu).
    /// </summary>
    [AttributeUsage(AttributeTargets.Method)]
    public sealed class EventOwnerAttribute : Attribute, IAsyncActionFilter
    {
        private readonly string _eventParameter;
        public string? OrSelf { get; set; }
        public EventOwnerAttribute(string eventParameter = "eventId") => _eventParameter = eventParameter;

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var principal = context.HttpContext.User;
            var allowed = OrSelf != null && principal.IsSelf(context.RequestValue(OrSelf));
            if (!allowed)
            {
                var db = context.HttpContext.RequestServices.GetRequiredService<IMongoDatabase>();
                allowed = await Access.OwnsEventAsync(db, principal, context.RequestValue(_eventParameter));
            }

            if (!allowed)
            {
                context.Result = Access.Forbidden();
                return;
            }
            await next();
        }
    }

    /// <summary>Promo kodove u odgovoru vidi samo organizator tog događaja.</summary>
    public sealed class HidePromoCodesFilter : IAsyncResultFilter
    {
        private readonly IMongoDatabase _db;
        public HidePromoCodesFilter(IMongoDatabase db) => _db = db;

        public async Task OnResultExecutionAsync(ResultExecutingContext context, ResultExecutionDelegate next)
        {
            if (context.Result is ObjectResult { Value: not null } result)
            {
                IEnumerable<object>? events = result.Value switch
                {
                    EventDto or Event => new[] { result.Value },
                    IEnumerable<EventDto> list => list,
                    _ => null
                };

                if (events != null)
                {
                    var principal = context.HttpContext.User;
                    var userId = principal.UserId();
                    var owned = new HashSet<string>();
                    if (ObjectId.TryParse(userId, out _))
                    {
                        var user = await _db.GetCollection<User>("Users").Find(u => u.Id == userId).FirstOrDefaultAsync();
                        owned.UnionWith(user?.KreiraniEventovi ?? new List<string>());
                        var organized = await _db.GetCollection<Event>("Events")
                            .Find(e => e.OrganizatorId == userId).Project(e => e.Id).ToListAsync();
                        owned.UnionWith(organized);
                    }

                    bool Owns(string id) => principal.IsAdmin() || owned.Contains(id);

                    foreach (var item in events)
                    {
                        if (item is EventDto dto && !Owns(dto.Id)) dto.PromoKodovi = new();
                        else if (item is Event ev && !Owns(ev.Id)) ev.PromoKodovi = new();
                    }
                }
            }
            await next();
        }
    }
}
