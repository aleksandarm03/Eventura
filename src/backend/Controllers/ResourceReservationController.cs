using Microsoft.AspNetCore.Authorization;
using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using Eventura.API.Models;
using Eventura.API.Services;
using Eventura.API.DTOs;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ResourceReservationController : ControllerBase
    {
        private readonly IMongoCollection<User> _usersCollection;
        private readonly IMongoCollection<Event> _eventsCollection;
        private readonly UserService _userService;

        public ResourceReservationController(IMongoDatabase database, UserService userService)
        {
            _usersCollection = database.GetCollection<User>("Users");
            _eventsCollection = database.GetCollection<Event>("Events");
            _userService = userService;
        }

        /// <summary>
        /// Rezerviše resurse za događaj
        /// </summary>
        [HttpPost("reserve")]
        public async Task<IActionResult> ReserveResources([FromBody] ReserveResourcesRequest request)
        {
            request.UserId = User.UserId(); // rezervacija uvek za prijavljenog korisnika
            try
            {
                // Proveri da li korisnik postoji
                var user = await _usersCollection.Find(u => u.Id == request.UserId).FirstOrDefaultAsync();
                if (user == null)
                    return NotFound("Korisnik nije pronađen");

                // Proveri da li događaj postoji
                var eventObj = await _eventsCollection.Find(e => e.Id == request.EventId).FirstOrDefaultAsync();
                if (eventObj == null)
                    return NotFound("Događaj nije pronađen");

                // Proveri dostupnost resursa
                var validationResult = await ValidateResourceAvailability(request.EventId, request.Resources);
                if (!validationResult.IsValid)
                    return BadRequest(validationResult.ErrorMessage);

                if (HasPaidResource(eventObj, request.Resources))
                    return BadRequest("Plaćeni resursi se rezervišu kroz korpu i plaćanje");

                // Dodaj rezervacije u korisnikov profil
                var rezervisaniResursi = request.Resources.Select(r => new User.RezervisanResurs
                {
                    EventId = request.EventId,
                    ResursId = r.ResursId,
                    Kolicina = r.Kolicina,
                    Cena = r.Cena,
                    DatumRezervacije = DateTime.UtcNow
                }).ToList();

                // Ažuriraj korisnika
                var update = Builders<User>.Update.PushEach(u => u.RezervisaniResursi, rezervisaniResursi);
                await _usersCollection.UpdateOneAsync(u => u.Id == request.UserId, update);

                // Ažuriraj dostupnost resursa u događaju
                await UpdateEventResourceAvailability(request.EventId, request.Resources);

                return Ok(new { message = "Resursi uspešno rezervisani", rezervisaniResursi });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri rezervaciji resursa: {ex.Message}");
                return StatusCode(500, "Greška pri rezervaciji resursa");
            }
        }

        /// <summary>
        /// Proverava dostupnost resursa za događaj
        /// </summary>
        [HttpGet("availability/{eventId}")]
        [AllowAnonymous]
        public async Task<IActionResult> CheckResourceAvailability(string eventId)
        {
            try
            {
                var eventObj = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (eventObj == null)
                    return NotFound("Događaj nije pronađen");

                // Dohvati sve resurse za događaj
                var resursi = eventObj.Resursi ?? new List<Resource>();
                
                var availability = resursi.Select(r => new
                {
                    ResursId = r.Id,
                    Naziv = r.Naziv,
                    UkupnaKolicina = r.Rezervacija?.Kolicina ?? 0,
                    Rezervisano = r.Rezervacija?.Rezervisano ?? 0,
                    Dostupno = Math.Max(0, (r.Rezervacija?.Kolicina ?? 0) - (r.Rezervacija?.Rezervisano ?? 0)),
                    Cena = r.Rezervacija?.Cena ?? 0,
                    ZaRezervaciju = r.Rezervacija?.ZaRezervaciju ?? false
                }).Where(r => r.ZaRezervaciju).ToList();

                return Ok(availability);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri proveri dostupnosti resursa: {ex.Message}");
                return StatusCode(500, "Greška pri proveri dostupnosti resursa");
            }
        }

        /// <summary>
        /// Uklanja rezervaciju resursa
        /// </summary>
        [HttpDelete("cancel/{userId}/{eventId}/{resursId}")]
        [EventOwner("eventId", OrSelf = "userId")]
        public async Task<IActionResult> CancelResourceReservation(string userId, string eventId, string resursId)
        {
            try
            {
                // Prvo dohvati informacije o rezervaciji da znamo količinu
                var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
                if (user == null)
                    return NotFound("Korisnik nije pronađen");

                var rezervacija = user.RezervisaniResursi?.FirstOrDefault(r => 
                    r.EventId == eventId && r.ResursId == resursId);
                
                if (rezervacija == null)
                    return NotFound("Rezervacija nije pronađena");

                // Ukloni rezervaciju iz korisnikovog profila
                var update = Builders<User>.Update.PullFilter(u => u.RezervisaniResursi, 
                    r => r.EventId == eventId && r.ResursId == resursId);
                
                var result = await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
                
                if (result.ModifiedCount == 0)
                    return NotFound("Rezervacija nije pronađena");

                // Ažuriraj dostupnost resursa u događaju
                await UpdateEventResourceAvailabilityOnCancel(eventId, resursId, rezervacija.Kolicina);

                return Ok(new { message = "Rezervacija uspešno otkazana" });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri otkazivanju rezervacije: {ex.Message}");
                return StatusCode(500, "Greška pri otkazivanju rezervacije");
            }
        }

        /// <summary>
        /// Proverava da li su resursi i dalje dostupni pre finalizacije kupovine
        /// </summary>
        [HttpPost("validate-purchase")]
        public async Task<IActionResult> ValidateResourcesForPurchase([FromBody] ValidatePurchaseRequest request)
        {
            try
            {
                var validationResult = await ValidateResourceAvailability(request.EventId, request.Resources);
                if (!validationResult.IsValid)
                {
                    return BadRequest(new { 
                        isValid = false, 
                        errorMessage = validationResult.ErrorMessage,
                        unavailableResources = validationResult.UnavailableResources 
                    });
                }

                return Ok(new { isValid = true, message = "Svi resursi su dostupni" });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri validaciji resursa za kupovinu: {ex.Message}");
                return StatusCode(500, "Greška pri validaciji resursa za kupovinu");
            }
        }

        /// <summary>
        /// Rezerviše resurse u bulk modu (za kupovinu iz korpe)
        /// </summary>
        [HttpPost("bulk-reserve")]
        public async Task<IActionResult> BulkReserveResources([FromBody] BulkReserveResourcesRequest request)
        {
            request.UserId = User.UserId(); // rezervacija uvek za prijavljenog korisnika
            try
            {
                // Proveri da li korisnik postoji
                var user = await _usersCollection.Find(u => u.Id == request.UserId).FirstOrDefaultAsync();
                if (user == null)
                    return NotFound("Korisnik nije pronađen");

                // Proveri dostupnost svih resursa
                foreach (var eventResources in request.EventResources)
                {
                    var validationResult = await ValidateResourceAvailability(eventResources.EventId, eventResources.Resources);
                    if (!validationResult.IsValid)
                        return BadRequest(validationResult.ErrorMessage);

                    var ev = await _eventsCollection.Find(e => e.Id == eventResources.EventId).FirstOrDefaultAsync();
                    if (HasPaidResource(ev, eventResources.Resources))
                        return BadRequest("Plaćeni resursi se rezervišu kroz korpu i plaćanje");
                }

                // Dodaj sve rezervacije u korisnikov profil
                var allRezervisaniResursi = new List<User.RezervisanResurs>();
                foreach (var eventResources in request.EventResources)
                {
                    var rezervisaniResursi = eventResources.Resources.Select(r => new User.RezervisanResurs
                    {
                        EventId = eventResources.EventId,
                        ResursId = r.ResursId,
                        Kolicina = r.Kolicina,
                        Cena = r.Cena,
                        DatumRezervacije = DateTime.UtcNow
                    }).ToList();
                    
                    allRezervisaniResursi.AddRange(rezervisaniResursi);
                }

                // Ažuriraj korisnika
                var update = Builders<User>.Update.PushEach(u => u.RezervisaniResursi, allRezervisaniResursi);
                await _usersCollection.UpdateOneAsync(u => u.Id == request.UserId, update);

                // Ažuriraj dostupnost resursa u svim događajima
                foreach (var eventResources in request.EventResources)
                {
                    await UpdateEventResourceAvailability(eventResources.EventId, eventResources.Resources);
                }

                return Ok(new { message = "Svi resursi uspešno rezervisani", rezervisaniResursi = allRezervisaniResursi });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri bulk rezervaciji resursa: {ex.Message}");
                return StatusCode(500, "Greška pri bulk rezervaciji resursa");
            }
        }

        private static bool HasPaidResource(Event? ev, List<ResourceReservationRequest> resources) =>
            resources.Any(r => (ev?.Resursi?.FirstOrDefault(x => x.Id == r.ResursId)?.Rezervacija?.Cena ?? 0) > 0);

        private async Task<ValidationResult> ValidateResourceAvailability(string eventId, List<ResourceReservationRequest> resources)
        {
            var eventObj = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (eventObj == null)
                return new ValidationResult { IsValid = false, ErrorMessage = "Događaj nije pronađen" };

            var unavailableResources = new List<ResourceReservationRequest>();

            foreach (var resource in resources)
            {
                var eventResource = eventObj.Resursi?.FirstOrDefault(r => r.Id == resource.ResursId);
                if (eventResource == null)
                    return new ValidationResult { IsValid = false, ErrorMessage = $"Resurs {resource.ResursId} nije pronađen" };

                var rezervacija = eventResource.Rezervacija;
                if (rezervacija == null || !rezervacija.ZaRezervaciju)
                    return new ValidationResult { IsValid = false, ErrorMessage = $"Resurs {eventResource.Naziv} nije dostupan za rezervaciju" };

                if (resource.Kolicina <= 0)
                    return new ValidationResult { IsValid = false, ErrorMessage = "Količina mora biti veća od nule" };

                var dostupno = Math.Max(0, rezervacija.Kolicina - rezervacija.Rezervisano);
                if (resource.Kolicina > dostupno)
                {
                    unavailableResources.Add(resource);
                }
            }

            return new ValidationResult 
            { 
                IsValid = unavailableResources.Count == 0, 
                ErrorMessage = unavailableResources.Count == 0 ? string.Empty : "Nedovoljna količina za neke resurse",
                UnavailableResources = unavailableResources 
            };
        }

        private async Task UpdateEventResourceAvailability(string eventId, List<ResourceReservationRequest> resources)
        {
            foreach (var resource in resources)
            {
                // Ažuriraj Rezervisano polje za specifičan resurs u događaju
                var filter = Builders<Event>.Filter.And(
                    Builders<Event>.Filter.Eq(e => e.Id, eventId),
                    Builders<Event>.Filter.ElemMatch(e => e.Resursi, r => r.Id == resource.ResursId)
                );

                var update = Builders<Event>.Update
                    .Inc("Resursi.$.Rezervacija.Rezervisano", resource.Kolicina);

                await _eventsCollection.UpdateOneAsync(filter, update);

                // Proveri da li je resurs potpuno rezervisan i ažuriraj ZaRezervaciju ako je potrebno
                var eventObj = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (eventObj != null)
                {
                    var eventResource = eventObj.Resursi?.FirstOrDefault(r => r.Id == resource.ResursId);
                    if (eventResource?.Rezervacija != null)
                    {
                        var rezervacija = eventResource.Rezervacija;
                        if (rezervacija.Rezervisano >= rezervacija.Kolicina)
                        {
                            // Ažuriraj ZaRezervaciju na false ako je resurs potpuno rezervisan
                            var zaRezervacijuFilter = Builders<Event>.Filter.And(
                                Builders<Event>.Filter.Eq(e => e.Id, eventId),
                                Builders<Event>.Filter.ElemMatch(e => e.Resursi, r => r.Id == resource.ResursId)
                            );

                            var zaRezervacijuUpdate = Builders<Event>.Update
                                .Set("Resursi.$.Rezervacija.ZaRezervaciju", false);

                            await _eventsCollection.UpdateOneAsync(zaRezervacijuFilter, zaRezervacijuUpdate);
                        }
                    }
                }
            }
        }

        private async Task UpdateEventResourceAvailabilityOnCancel(string eventId, string resursId, int kolicina)
        {
            var filter = Builders<Event>.Filter.And(
                Builders<Event>.Filter.Eq(e => e.Id, eventId),
                Builders<Event>.Filter.ElemMatch(e => e.Resursi, r => r.Id == resursId)
            );

            var update = Builders<Event>.Update
                .Inc("Resursi.$.Rezervacija.Rezervisano", -kolicina);

            await _eventsCollection.UpdateOneAsync(filter, update);

            // Proveri da li je resurs potpuno rezervisan i ažuriraj ZaRezervaciju ako je potrebno
            var eventObj = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (eventObj != null)
            {
                var eventResource = eventObj.Resursi?.FirstOrDefault(r => r.Id == resursId);
                if (eventResource?.Rezervacija != null)
                {
                    var rezervacija = eventResource.Rezervacija;
                    if (rezervacija.Rezervisano < rezervacija.Kolicina)
                    {
                        // Ažuriraj ZaRezervaciju na true ako je resurs ponovo dostupan za rezervaciju
                        var zaRezervacijuFilter = Builders<Event>.Filter.And(
                            Builders<Event>.Filter.Eq(e => e.Id, eventId),
                            Builders<Event>.Filter.ElemMatch(e => e.Resursi, r => r.Id == resursId)
                        );

                        var zaRezervacijuUpdate = Builders<Event>.Update
                            .Set("Resursi.$.Rezervacija.ZaRezervaciju", true);

                        await _eventsCollection.UpdateOneAsync(zaRezervacijuFilter, zaRezervacijuUpdate);
                    }
                }
            }
        }
    }

    public class ReserveResourcesRequest
    {
        public string UserId { get; set; } = string.Empty;
        public string EventId { get; set; } = string.Empty;
        public List<ResourceReservationRequest> Resources { get; set; } = new();
    }

    public class ResourceReservationRequest
    {
        public string ResursId { get; set; } = string.Empty;
        public int Kolicina { get; set; } = 1;
        public decimal Cena { get; set; } = 0;
    }

    public class ValidationResult
    {
        public bool IsValid { get; set; }
        public string ErrorMessage { get; set; } = string.Empty;
        public List<ResourceReservationRequest> UnavailableResources { get; set; } = new();
    }

    public class ValidatePurchaseRequest
    {
        public string EventId { get; set; } = string.Empty;
        public List<ResourceReservationRequest> Resources { get; set; } = new();
    }

    public class BulkReserveResourcesRequest
    {
        public string UserId { get; set; } = string.Empty;
        public List<EventResources> EventResources { get; set; } = new();
    }

    public class EventResources
    {
        public string EventId { get; set; } = string.Empty;
        public List<ResourceReservationRequest> Resources { get; set; } = new();
    }
}
