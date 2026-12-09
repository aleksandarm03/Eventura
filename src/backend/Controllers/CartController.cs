using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Eventura.API.DTOs;
using Eventura.API.Models;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MongoDB.Driver;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/cart")]
    public class CartController : ControllerBase
    {
        private readonly CartService _cartService;
        private readonly PromoCodeService _promoCodeService;
        private readonly ILogger<CartController> _logger;

        public CartController(CartService cartService, PromoCodeService promoCodeService, ILogger<CartController> logger)
        {
            _cartService = cartService;
            _promoCodeService = promoCodeService;
            _logger = logger;
        }

        [HttpGet("{userId}")]
        [SelfOnly("userId")]
        public async Task<IActionResult> GetCart(string userId)
        {
            var korpa = await _cartService.GetCartAsync(userId);
            return Ok(korpa);
        }

        [HttpPost("{userId}/dodaj")]
        [SelfOnly("userId")]
        public async Task<IActionResult> AddToCart(string userId, [FromBody] CartItemDto item)
        {
            var success = await _cartService.AddToCartAsync(userId, item);
            if (!success)
                return BadRequest("Neuspešno dodavanje — proveri korisnika, događaj i dostupnost karata.");
            return Ok("Dodato u korpu.");
        }

        [HttpDelete("{userId}/obrisi")]
        [SelfOnly("userId")]
        public async Task<IActionResult> RemoveItem(string userId, [FromQuery] string eventId, [FromQuery] string tipKarte, 
            [FromQuery] string? ticketCategory = null, [FromQuery] int? dan = null, [FromQuery] DateTime? datum = null)
        {
            var success = await _cartService.RemoveFromCartAsync(userId, eventId, tipKarte, ticketCategory, dan, datum);
            return success ? Ok("Uklonjeno.") : NotFound("Korisnik nije pronađen.");
        }

        [HttpPut("{userId}/smanji")]
        [SelfOnly("userId")]
        public async Task<IActionResult> DecreaseItem(string userId, [FromQuery] string eventId, [FromQuery] string tipKarte, 
            [FromQuery] int kolicina = 1, [FromQuery] string? ticketCategory = null, [FromQuery] int? dan = null, [FromQuery] DateTime? datum = null)
        {
            var success = await _cartService.DecreaseCartItemQuantityAsync(userId, eventId, tipKarte, kolicina, ticketCategory, dan, datum);
            return success ? Ok("Smanjeno.") : BadRequest("Neuspešno smanjenje.");
        }

        [HttpPost("validate-promo-code")]
        public async Task<IActionResult> ValidatePromoCode([FromBody] PromoCodeValidationRequest request)
        {
            request.UserId = User.UserId();
            var result = await _promoCodeService.ValidatePromoCodeAsync(request);
            
            return Ok(result);
        }

        [HttpPost("{userId}/dodaj-resurs")]
        [SelfOnly("userId")]
        public async Task<IActionResult> DodajResurs(string userId, [FromBody] DodajResursRequest request)
        {
            try
            {
                _logger.LogInformation($"DodajResurs called with userId: {userId}");
                _logger.LogInformation($"Request body: {System.Text.Json.JsonSerializer.Serialize(request)}");
                
                if (string.IsNullOrEmpty(userId))
                {
                    _logger.LogWarning("UserId is null or empty");
                    return BadRequest("UserId je obavezan");
                }

                if (request == null)
                {
                    _logger.LogWarning("Request is null");
                    return BadRequest("Request je obavezan");
                }

                // Validacija resursa
                if (string.IsNullOrEmpty(request.ResursId))
                {
                    _logger.LogWarning($"ResursId is null or empty. Request: {System.Text.Json.JsonSerializer.Serialize(request)}");
                    return BadRequest("ResursId je obavezan");
                }

                // Dohvati korisnika
                var database = HttpContext.RequestServices.GetRequiredService<IMongoDatabase>();
                var usersCollection = database.GetCollection<User>("Users");
                var user = await usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
                if (user == null)
                {
                    _logger.LogWarning($"User not found for userId: {userId}");
                    return NotFound("Korisnik nije pronađen");
                }
                _logger.LogInformation($"User found: {user.Email}");

                // Dohvati event da proverimo da li je besplatan
                var eventsCollection = database.GetCollection<Event>("Events");
                var eventObj = await eventsCollection.Find(e => e.Id == request.EventId).FirstOrDefaultAsync();
                if (eventObj == null)
                {
                    _logger.LogWarning($"Event not found for eventId: {request.EventId}");
                    return NotFound("Event nije pronađen");
                }
                _logger.LogInformation($"Event found: {eventObj.Naziv}");

                // Ukloni ovu validaciju - dozvoli dodavanje resursa za sve događaje
                _logger.LogInformation($"Event {eventObj.Naziv} - allowing resource addition regardless of ticket types");

                // Dohvati resurs iz događaja da proverimo dostupnost
                var resource = eventObj.Resursi?.FirstOrDefault(r => r.Id == request.ResursId);
                if (resource == null)
                {
                    _logger.LogWarning($"Resource not found in event for resursId: {request.ResursId}");
                    return NotFound("Resurs nije pronađen u događaju");
                }
                _logger.LogInformation($"Resource found: {resource.Naziv}");
                _logger.LogInformation($"Resource details: Kolicina={resource.Rezervacija.Kolicina}, Rezervisano={resource.Rezervacija.Rezervisano}, ZaRezervaciju={resource.Rezervacija.ZaRezervaciju}, Cena={resource.Rezervacija.Cena}");

                // Proveri da li je resurs dostupan za rezervaciju
                if (!resource.Rezervacija.ZaRezervaciju)
                {
                    _logger.LogWarning($"Resource {resource.Naziv} is not available for reservation. ZaRezervaciju: {resource.Rezervacija.ZaRezervaciju}");
                    _logger.LogWarning($"Resource availability details: Kolicina={resource.Rezervacija.Kolicina}, Rezervisano={resource.Rezervacija.Rezervisano}");
                    return BadRequest("Resurs nije dostupan za rezervaciju");
                }
                _logger.LogInformation($"Resource {resource.Naziv} is available for reservation");

                // Proveri da li je resurs već u korpi
                var existingCartItem = user.Korpa?.FirstOrDefault(item => 
                    item.EventId == request.EventId && 
                    item.TipKarte == "resurs" && 
                    item.ResursId == request.ResursId);

                if (existingCartItem != null)
                {
                    _logger.LogWarning($"Resource {request.ResursId} is already in cart for user {userId} and event {request.EventId}");
                    return BadRequest("Resurs je već u korpi");
                }
                _logger.LogInformation($"Resource {request.ResursId} is not in cart, proceeding with addition");

                // Dodaj resurs u korpu
                if (user.Korpa == null)
                {
                    user.Korpa = new List<User.CartItem>();
                }

                var cartItem = new User.CartItem
                {
                    EventId = request.EventId,
                    TipKarte = "resurs",
                    Kolicina = 1, // Uvek 1 za resurse
                    ResursId = request.ResursId,
                    Cena = resource.Rezervacija.Cena, // cenu određuje server
                    Naziv = resource.Naziv,
                    NazivDogadjaja = eventObj.Naziv, // Dodajemo naziv događaja
                    BannerSlika = eventObj.Slike != null && eventObj.Slike.Count > 0 ? eventObj.Slike[0].Base64 : "", // Dodajemo banner sliku događaja
                    DatumDodavanja = DateTime.UtcNow
                };

                _logger.LogInformation($"Created CartItem: EventId={cartItem.EventId}, TipKarte={cartItem.TipKarte}, ResursId={cartItem.ResursId}, Cena={cartItem.Cena}, Naziv={cartItem.Naziv}");

                user.Korpa.Add(cartItem);
                _logger.LogInformation($"Added CartItem to user's cart. Cart count: {user.Korpa.Count}");

                // Ažuriraj korisnika direktno u bazi
                _logger.LogInformation($"Updating user {userId} in database");
                var updateResult = await usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
                _logger.LogInformation($"Database update result: ModifiedCount={updateResult.ModifiedCount}, MatchedCount={updateResult.MatchedCount}");

                return Ok(new { message = "Resurs je uspešno dodat u korpu" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Greška pri dodavanju resursa u korpu");
                _logger.LogError($"Exception details: {ex.Message}");
                _logger.LogError($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, "Došlo je do greške na serveru");
            }
        }

        [HttpDelete("{userId}/obrisi-resurs")]
        [SelfOnly("userId")]
        public async Task<IActionResult> ObrisiResurs(string userId, [FromQuery] string eventId, [FromQuery] string resursId)
        {
            try
            {
                _logger.LogInformation($"ObrisiResurs called with userId: {userId}, eventId: {eventId}, resursId: {resursId}");
                
                if (string.IsNullOrEmpty(userId))
                {
                    _logger.LogWarning("UserId is null or empty");
                    return BadRequest("UserId je obavezan");
                }

                if (string.IsNullOrEmpty(eventId))
                {
                    _logger.LogWarning("EventId is null or empty");
                    return BadRequest("EventId je obavezan");
                }

                if (string.IsNullOrEmpty(resursId))
                {
                    _logger.LogWarning("ResursId is null or empty");
                    return BadRequest("ResursId je obavezan");
                }

                // Dobijamo konekciju do baze - koristi IMongoDatabase umesto MongoClient
                var database = HttpContext.RequestServices.GetRequiredService<IMongoDatabase>();
                var usersCollection = database.GetCollection<User>("Users");

                // Pronađi korisnika
                var user = await usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
                if (user == null)
                {
                    _logger.LogWarning($"User with id {userId} not found");
                    return NotFound("Korisnik nije pronađen");
                }

                if (user.Korpa == null || !user.Korpa.Any())
                {
                    _logger.LogWarning($"User {userId} has no cart items");
                    return NotFound("Korpa je prazna");
                }

                // Pronađi i ukloni resurs iz korpe
                var resourceIndex = user.Korpa.FindIndex(item => 
                    item.EventId == eventId && 
                    item.TipKarte == "resurs" && 
                    item.ResursId == resursId);

                if (resourceIndex == -1)
                {
                    _logger.LogWarning($"Resource {resursId} not found in cart for user {userId} and event {eventId}");
                    return NotFound("Resurs nije pronađen u korpi");
                }

                // Ukloni resurs iz korpe po indeksu
                user.Korpa.RemoveAt(resourceIndex);
                _logger.LogInformation($"Removed resource {resursId} from cart. Remaining cart items: {user.Korpa.Count}");

                // Ažuriraj korisnika u bazi
                var updateResult = await usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
                _logger.LogInformation($"Database update result: ModifiedCount={updateResult.ModifiedCount}, MatchedCount={updateResult.MatchedCount}");

                return Ok(new { message = "Resurs je uspešno uklonjen iz korpe" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Greška pri uklanjanju resursa iz korpe");
                _logger.LogError($"Exception details: {ex.Message}");
                _logger.LogError($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, "Došlo je do greške na serveru");
            }
        }
    }
}