using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using MongoDB.Driver;
using MongoDB.Bson;
using System;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventController : ControllerBase
    {
        private readonly EventService _eventService;

        public EventController(EventService eventService)
        {
            _eventService = eventService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<List<EventDto>>> GetAll()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub") ?? User.FindFirstValue("id");
            var list = await _eventService.GetAllAsync();
            if (!string.IsNullOrEmpty(userId))
            {
                var db = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var users = db.GetCollection<User>("Users");
                var user = await users.Find(u => u.Id == userId).FirstOrDefaultAsync();
                var favs = user?.FavoriteEventIds ?? new List<string>();
                var favSet = new HashSet<string>(favs);
                foreach (var ev in list) ev.IsFavourite = favSet.Contains(ev.Id);
            }
            return Ok(list);
        }

        [HttpGet("{id:length(24)}")]
        [AllowAnonymous]
        public async Task<ActionResult<EventDto>> GetById(string id)
        {
            var ev = await _eventService.GetByIdAsync(id);
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub") ?? User.FindFirstValue("id");
            if (ev != null && !string.IsNullOrEmpty(userId))
            {
                var db = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var users = db.GetCollection<User>("Users");
                var user = await users.Find(u => u.Id == userId).FirstOrDefaultAsync();
                var favs = user?.FavoriteEventIds ?? new List<string>();
                ev.IsFavourite = favs.Contains(id);
            }
            if (ev == null)
                return NotFound();
            return Ok(ev);
        }

        [HttpPost]
        [Authorize(Roles = "ORGANIZATOR," + Access.Admin)]
        public async Task<ActionResult> Create([FromBody] EventDto newEvent)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            // Izvlacenje ID korisnika iz JWT tokena
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub") ?? User.FindFirstValue("id");
            if (string.IsNullOrEmpty(userId))
                return Unauthorized("Nije moguće pronaći ID korisnika u tokenu.");
            
            await _eventService.CreateAsync(newEvent, userId);
            // MongoDB će automatski generisati ID, ali ga ne možemo direktno dohvatiti
            // Vraćamo 201 Created sa generičkim URL-om
            return Created($"/api/Event", newEvent);
        }

        [HttpPut("{id:length(24)}")]
        [EventOwner("id")]
        public async Task<IActionResult> Update(string id, EventDto updatedEvent)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var existing = await _eventService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            updatedEvent.Id = id; // osiguraj ID ostaje isti
            var result = await _eventService.UpdateAsync(id, updatedEvent);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpPatch("{id:length(24)}")]
        [EventOwner("id")]
        public async Task<IActionResult> PartialUpdate(string id, [FromBody] Dictionary<string, object> updates)
        {
            var existing = await _eventService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            var result = await _eventService.PartialUpdateAsync(id, updates);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpDelete("{id:length(24)}")]
        [EventOwner("id")]
        public async Task<IActionResult> Delete(string id)
        {
            var success = await _eventService.DeleteAsync(id);
            return success ? NoContent() : NotFound();
        }

        [HttpDelete("clear-all")]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> ClearAllEvents()
        {
            await _eventService.ClearAllAsync();
            return NoContent();
        }

        [HttpPost("filter")]
        [AllowAnonymous]
        public async Task<IActionResult> FilterEvents([FromBody] EventFilterRequestDTO filter)
        {
            var result = await _eventService.FilterEventsAsync(filter);
            return Ok(result);
        }


        [HttpGet("for-user/{userId}")]
        [SelfOnly("userId")]
        public async Task<ActionResult<List<EventDto>>> GetEventsForUser(string userId)
        {
            // Pristup kolekciji korisnika
            var usersCollection = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
            var userCol = usersCollection.GetCollection<User>("Users");
            var user = await userCol.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.KreiraniEventovi == null || user.KreiraniEventovi.Count == 0)
                return Ok(new List<EventDto>());

            var events = await _eventService.GetByIdsAsync(user.KreiraniEventovi);
            return Ok(events);
        }

        [HttpGet("applied-for-user/{userId}")]
        [SelfOnly("userId")]
        public async Task<ActionResult<List<EventDto>>> GetAppliedEventsForUser(string userId)
        {
            // Pristup kolekciji korisnika
            var usersCollection = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
            var userCol = usersCollection.GetCollection<User>("Users");
            var user = await userCol.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.PrijavljeniEventovi == null || user.PrijavljeniEventovi.Count == 0)
                return Ok(new List<EventDto>());

            var events = await _eventService.GetByIdsAsync(user.PrijavljeniEventovi);
            return Ok(events);
        }

        [HttpGet("cities")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAllCities()
        {
            var cities = await _eventService.GetAllCitiesAsync();
            return Ok(cities);
        }

        [HttpGet("demographics/{eventId}")]
        [EventOwner("eventId")]
        public async Task<IActionResult> GetEventDemographics(string eventId)
        {
            try
            {
                // Pristup kolekciji korisnika
                var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var usersCollection = database.GetCollection<User>("Users");
                
                // Filtriraj korisnike koji imaju kupljene karte za ovaj događaj
                var filter = Builders<User>.Filter.ElemMatch(u => u.KupljeneKarte, 
                    ticket => ticket.EventId == eventId);
                
                var users = await usersCollection.Find(filter).ToListAsync();
                
                // Grupiši korisnike po godinama
                var demographics = new Dictionary<string, int>
                {
                    { "18-25", 0 },
                    { "26-35", 0 },
                    { "36-45", 0 },
                    { "46-55", 0 },
                    { "55+", 0 }
                };
                
                                 foreach (var user in users)
                 {
                     if (!string.IsNullOrEmpty(user.DatumRodjenja))
                     {
                         // Pokušaj da parsiraš datum iz string-a
                         if (DateTime.TryParse(user.DatumRodjenja, out DateTime datumRodjenja))
                         {
                             var age = DateTime.Now.Year - datumRodjenja.Year;
                             
                             // Proveri da li je rođendan prošao ove godine
                             if (DateTime.Now < datumRodjenja.AddYears(age))
                                 age--;
                             
                             if (age >= 18 && age <= 25)
                                 demographics["18-25"]++;
                             else if (age >= 26 && age <= 35)
                                 demographics["26-35"]++;
                             else if (age >= 36 && age <= 45)
                                 demographics["36-45"]++;
                             else if (age >= 46 && age <= 55)
                                 demographics["46-55"]++;
                             else if (age > 55)
                                 demographics["55+"]++;
                         }
                     }
                 }
                
                return Ok(demographics);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri dohvatanju demografije: {ex.Message}");
                return Ok(new Dictionary<string, int>
                {
                    { "18-25", 0 },
                    { "26-35", 0 },
                    { "36-45", 0 },
                    { "46-55", 0 },
                    { "55+", 0 }
                });
            }
        }

        [HttpGet("sales-timeline/{eventId}")]
        [EventOwner("eventId")]
        public async Task<IActionResult> GetEventSalesTimeline(string eventId)
        {
            try
            {
                // Pristup kolekciji korisnika
                var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var usersCollection = database.GetCollection<User>("Users");
                
                // Filtriraj korisnike koji imaju kupljene karte za ovaj događaj
                var filter = Builders<User>.Filter.ElemMatch(u => u.KupljeneKarte, 
                    ticket => ticket.EventId == eventId);
                
                var users = await usersCollection.Find(filter).ToListAsync();
                
                // Dohvati događaj da vidimo kada je kreiran/objavljen
                var eventsCollection = database.GetCollection<Event>("Events");
                var eventFilter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var eventData = await eventsCollection.Find(eventFilter).FirstOrDefaultAsync();
                
                // Grupiši prodaju po datumima od kreiranja događaja do danas
                var salesByDate = new Dictionary<string, int>();
                var endDate = DateTime.Now.Date;
                
                // Koristi datum početka događaja minus 30 dana kao početni datum
                // jer se karte mogu kupiti i pre početka događaja (npr. 2 nedelje ranije)
                var startDate = eventData != null 
                    ? eventData.DatumOd.Date.AddDays(-7) 
                    : DateTime.Now.AddDays(-30);
                
                // Inicijalizuj sve datume sa 0
                for (var date = startDate; date <= endDate; date = date.AddDays(1))
                {
                    salesByDate[date.ToString("dd.MM.yyyy")] = 0;
                }
                
                // Prebroj karte po datumima kupovine
                foreach (var user in users)
                {
                    if (user.KupljeneKarte != null)
                    {
                        foreach (var ticket in user.KupljeneKarte.Where(t => t.EventId == eventId))
                        {
                            var purchaseDate = ticket.DatumKupovine.Date;
                            if (purchaseDate >= startDate && purchaseDate <= endDate)
                            {
                                var dateKey = purchaseDate.ToString("dd.MM.yyyy");
                                if (salesByDate.ContainsKey(dateKey))
                                {
                                    salesByDate[dateKey]++;
                                }
                            }
                        }
                    }
                }
                
                return Ok(new
                {
                    labels = salesByDate.Keys.ToList(),
                    data = salesByDate.Values.ToList()
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri dohvatanju timeline-a prodaje: {ex.Message}");
                return Ok(new
                {
                    labels = new List<string>(),
                    data = new List<int>()
                });
            }
        }


        [HttpGet("resources")]
        public async Task<IActionResult> GetAllResources()
        {
            var resources = await _eventService.GetAllResourcesAsync();
            return Ok(resources);
        }

        [HttpPost("multiple")]
        [AllowAnonymous]
        public async Task<IActionResult> GetMultipleByIds([FromBody] List<string> ids)
        {
            if (ids == null || ids.Count == 0)
                return Ok(new List<EventDto>());
            var events = await _eventService.GetByIdsAsync(ids);
            return Ok(events);
        }

        [HttpGet("recommended/{userId}")]
        [SelfOnly("userId")]
        public async Task<ActionResult<List<EventDto>>> GetRecommendedEvents(string userId)
        {
            try
            {
                // Pristup kolekcijama
                var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var usersCollection = database.GetCollection<User>("Users");
                var ticketsCollection = database.GetCollection<Ticket>("Tickets");

                // Dohvati korisnika i njegove preferencije
                var user = await usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
                
                if (user == null)
                {
                    // Ako korisnik ne postoji, vrati top 10 događaja
                    return Ok(await _eventService.GetTopSellingEventsAsync(10));
                }

                // Proveri da li je korisnik popunio CRM pitanja
                if (!user.CRM)
                {
                    // Ako nema preferencija, vrati top 10 događaja
                    return Ok(await _eventService.GetTopSellingEventsAsync(10));
                }

                // Ako ima preferencije, vrati personalizovane preporuke
                var recommendedEvents = await _eventService.GetPersonalizedRecommendationsAsync(user);
                
                return Ok(recommendedEvents);
            }
            catch (Exception ex)
            {
                // U slučaju greške, vrati top 10 događaja
                return Ok(await _eventService.GetTopSellingEventsAsync(10));
            }
        }

        [HttpGet("top-selling")]
        [AllowAnonymous]
        public async Task<ActionResult<List<EventDto>>> GetTopSellingEvents()
        {
            try
            {
                var topSellingEvents = await _eventService.GetTopSellingEventsAsync(10);
                return Ok(topSellingEvents);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpGet("similar/{eventId}")]
        [AllowAnonymous]
        public async Task<ActionResult<List<EventDto>>> GetSimilarEvents(string eventId)
        {
            try
            {
                var similarEvents = await _eventService.GetSimilarEventsAsync(eventId, 5);
                return Ok(similarEvents);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpGet("similar-to-cart/{userId}")]
        [SelfOnly("userId")]
        public async Task<ActionResult<List<EventDto>>> GetSimilarEventsToCart(string userId)
        {
            try
            {
                var similarEvents = await _eventService.GetSimilarEventsToCartAsync(userId, 6);
                return Ok(similarEvents);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpPost("{eventId}/add-resources")]
        [EventOwner("eventId")]
        public async Task<IActionResult> AddResourcesToEvent(string eventId, [FromBody] List<Resource> resources)
        {
            var ev = await _eventService.GetByIdRawAsync(eventId);
            if (ev == null)
                return NotFound();
            if (ev.Resursi == null)
                ev.Resursi = new List<Resource>();
            // Validacija i popunjavanje VlasnikId
            foreach (var res in resources)
            {
                if (string.IsNullOrEmpty(res.VlasnikId))
                {
                    res.VlasnikId = "UNKNOWN";
                }
            }
            ev.Resursi.AddRange(resources);
            await _eventService.ReplaceEventAsync(ev);
            return Ok(ev);
        }

        [HttpPost("{eventId}/request-resource")]
        [EventOwner("eventId")]
        public async Task<IActionResult> RequestResourceFromSupplier(string eventId, [FromBody] RequestResourceRequest request)
        {
            var success = await _eventService.RequestResourceFromSupplierAsync(eventId, request.SupplierId, request.ResourceIds);
            if (!success)
                return BadRequest(new { message = "Greška pri zahtevu za resurs" });
            return Ok(new { message = "Uspešno poslat zahtev za resurs" });
        }

        [HttpPost("{eventId}/apply-resource/{resourceId}")]
        public async Task<IActionResult> ApplyResourceToEvent(string eventId, string resourceId, [FromBody] ApplyResourceRequest request)
        {
            // Dozvoljeno organizatoru događaja i dobavljaču koji prijavljuje sopstveni resurs
            var db = HttpContext.RequestServices.GetRequiredService<IMongoDatabase>();
            var ownsResource = ObjectId.TryParse(resourceId, out _) && await db.GetCollection<Resource>("Resources")
                .Find(r => r.Id == resourceId && r.VlasnikId == User.UserId()).AnyAsync();
            if (!ownsResource && !await Access.OwnsEventAsync(db, User, eventId))
                return Access.Forbidden();

            var success = await _eventService.ApplyResourceToEventAsync(eventId, resourceId, request.DayIndexes);
            if (!success)
                return BadRequest(new { message = "Greška pri primeni resursa" });
            return Ok(new { message = "Uspešno primenjen resurs" });
        }

        [HttpGet("organizer-revenue/{organizerId}")]
        [SelfOnly("organizerId")]
        public async Task<IActionResult> GetOrganizerRevenue(string organizerId)
        {
            try
            {
                // Pristup kolekcijama
                var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
                var usersCollection = database.GetCollection<User>("Users");
                var eventsCollection = database.GetCollection<Event>("Events");
                var ticketsCollection = database.GetCollection<Ticket>("Tickets");

                // Dohvati korisnika i njegove kreirane događaje
                var user = await usersCollection.Find(u => u.Id == organizerId).FirstOrDefaultAsync();
                
                if (user == null || user.KreiraniEventovi == null || user.KreiraniEventovi.Count == 0)
                {
                    return Ok(new
                    {
                        totalRevenue = 0,
                        totalTickets = 0,
                        totalEvents = 0,
                        ticketRevenue = 0,
                        resourceRevenue = 0
                    });
                }

                // Dohvati sve događaje organizatora
                var organizerEvents = await _eventService.GetByIdsAsync(user.KreiraniEventovi);
                
                decimal totalRevenue = 0;
                decimal ticketRevenue = 0;
                decimal resourceRevenue = 0;
                int totalTickets = 0;

                foreach (var ev in organizerEvents)
                {
                    // Prihodi od karata - koristi novu logiku sa BrKupljenihKarata
                    if (ev.TipoviUlaznica != null && ev.TipoviUlaznica.Count > 0)
                    {
                        foreach (var tipUlaznice in ev.TipoviUlaznica)
                        {
                            // Računamo ukupnu količinu i cenu iz bundle i dnevnih karata
                            var ukupnaKolicina = 0;
                            var ukupnaCena = 0m;
                            var ukupnoKupljenih = 0;

                            if (tipUlaznice.BundleKarta != null)
                            {
                                ukupnaKolicina += tipUlaznice.BundleKarta.Kolicina;
                                ukupnaCena = tipUlaznice.BundleKarta.Cena;
                                ukupnoKupljenih += tipUlaznice.BundleKarta.BrKupljenihKarata;
                            }

                            if (tipUlaznice.DnevneKarte != null && tipUlaznice.DnevneKarte.Count > 0)
                            {
                                ukupnaKolicina += tipUlaznice.DnevneKarte.Sum(dk => dk.Kolicina);
                                ukupnaCena = tipUlaznice.DnevneKarte.First().Cena;
                                ukupnoKupljenih += tipUlaznice.DnevneKarte.Sum(dk => dk.BrKupljenihKarata);
                            }

                            if (ukupnoKupljenih > 0)
                            {
                                // Izračunaj prihod za ovaj tip ulaznice
                                decimal tipRevenue = ukupnaCena * ukupnoKupljenih;
                                ticketRevenue += tipRevenue;
                                totalTickets += ukupnoKupljenih;
                            }
                        }
                    }

                    // Prihodi od rezervisanih resursa
                    if (ev.Resursi != null && ev.Resursi.Count > 0)
                    {
                        foreach (var resurs in ev.Resursi)
                        {
                            if (resurs.Rezervacija != null && resurs.Rezervacija.ZaRezervaciju && resurs.Rezervacija.Rezervisano > 0)
                            {
                                // Izračunaj prihod od rezervisanih resursa
                                decimal resourceEventRevenue = resurs.Rezervacija.Cena * resurs.Rezervacija.Rezervisano;
                                resourceRevenue += resourceEventRevenue;
                            }
                        }
                    }
                }

                totalRevenue = ticketRevenue + resourceRevenue;

                return Ok(new
                {
                    totalRevenue = totalRevenue,
                    ticketRevenue = ticketRevenue,
                    resourceRevenue = resourceRevenue,
                    totalTickets = totalTickets,
                    totalEvents = organizerEvents.Count
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpPatch("{eventId}/location/{locationIndex}/markers")]
        [EventOwner("eventId")]
        public async Task<IActionResult> UpdateLocationMarkers(string eventId, int locationIndex, [FromBody] List<Event.MarkerInfo> markers)
        {
            var ev = await _eventService.GetByIdRawAsync(eventId);
            if (ev == null)
                return NotFound();
            if (ev.Lokacije == null || ev.Lokacije.Count <= locationIndex)
                return BadRequest("Lokacija ne postoji.");

            ev.Lokacije[locationIndex].Markeri = markers;
            await _eventService.ReplaceEventAsync(ev);
            return Ok(ev.Lokacije[locationIndex].Markeri);
        }

        [HttpDelete("{eventId}/remove-supplier/{supplierId}")]
        [EventOwner("eventId")]
        public async Task<IActionResult> RemoveSupplierFromEventDays(string eventId, string supplierId)
        {
            var success = await _eventService.RemoveSupplierFromEventDaysAsync(eventId, supplierId);
            if (!success)
                return BadRequest(new { message = "Greška pri uklanjanju dobavljača sa dana događaja" });
            return Ok(new { message = "Uspešno uklonjen dobavljač sa dana događaja" });
        }

        [HttpPatch("{eventId}/supplier/{supplierId}/resource/{resourceId}/days")]
        [EventOwner("eventId")]
        public async Task<IActionResult> UpdateResourceDays(string eventId, string supplierId, string resourceId, [FromBody] List<int> newDayIndexes)
        {
            var success = await _eventService.UpdateResourceDaysAsync(eventId, supplierId, resourceId, newDayIndexes);
            if (!success)
                return BadRequest(new { message = "Greška pri ažuriranju dana za resurs" });
            return Ok(new { message = "Uspešno ažurirani dani za resurs" });
        }

        [HttpPost("{eventId}/supplier/{supplierId}/add-resources")]
        [EventOwner("eventId")]
        public async Task<IActionResult> AddAdditionalResourcesFromSupplier(string eventId, string supplierId, [FromBody] AddAdditionalResourcesRequest request)
        {
            var success = await _eventService.AddAdditionalResourcesFromSupplierAsync(eventId, supplierId, request.ResourceIds, request.DayIndexes);
            if (!success)
                return BadRequest(new { message = "Greška pri dodavanju dodatnih resursa" });
            return Ok(new { message = "Uspešno dodati dodatni resursi" });
        }

        [HttpPatch("{eventId}/images")]
        [EventOwner("eventId")]
        public async Task<IActionResult> UpdateEventImages(string eventId, [FromBody] UpdateEventImagesRequest request)
        {
            if (request == null)
                return BadRequest(new { message = "Request body je obavezan." });

            var success = await _eventService.UpdateEventImagesAsync(eventId, request.Images);
            if (!success)
                return BadRequest(new { message = "Greška pri ažuriranju slika događaja" });
            
            return Ok(new { message = "Slike su uspešno ažurirane" });
        }

        [HttpPatch("{eventId}/resource/{resourceId}/rezervacija")]
        [EventOwner("eventId")]
        public async Task<IActionResult> UpdateResourceRezervacija(string eventId, string resourceId, [FromBody] Resource.RezervacijaInfo rezervacija)
        {
            var success = await _eventService.UpdateResourceRezervacijaAsync(eventId, resourceId, rezervacija);
            if (!success)
                return BadRequest(new { message = "Greška pri ažuriranju rezervacije resursa" });
            
            return Ok(new { message = "Rezervacija resursa je uspešno ažurirana" });
        }

        [HttpPut("{id:length(24)}/ticket-types")]
        [EventOwner("id")]
        public async Task<IActionResult> UpdateTicketTypes(string id, [FromBody] List<Event.TipUlaznice> ticketTypes)
        {
            var success = await _eventService.UpdateTicketTypesAsync(id, ticketTypes);
            if (!success)
                return BadRequest(new { message = "Greška pri ažuriranju tipova ulaznica" });
            
            return Ok(new { message = "Tipovi ulaznica su uspešno ažurirani" });
        }

        [HttpPut("{id:length(24)}/promo-codes")]
        [EventOwner("id")]
        public async Task<IActionResult> UpdatePromoCodes(string id, [FromBody] List<Event.PromoKodInfo> promoCodes)
        {
            var success = await _eventService.UpdatePromoCodesAsync(id, promoCodes);
            if (!success)
                return BadRequest(new { message = "Greška pri ažuriranju promo kodova" });
            
            return Ok(new { message = "Promo kodovi su uspešno ažurirani" });
        }

        [HttpPost("{eventId}/calculate-purchased-tickets")]
        [EventOwner("eventId")]
        public async Task<IActionResult> CalculatePurchasedTickets(string eventId)
        {
            try
            {
                var success = await _eventService.CalculatePurchasedTicketsAsync(eventId);
                if (!success)
                    return BadRequest(new { message = "Greška pri računanju kupljenih karata" });
                
                return Ok(new { success = true, message = "Broj kupljenih karata je uspešno ažuriran" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = $"Greška: {ex.Message}" });
            }
        }

        [HttpPatch("{id:length(24)}/toggle-ticket")]
        [EventOwner("id")]
        public async Task<IActionResult> ToggleTicketStatus(string id, [FromBody] DeactivateTicketRequest request)
        {
            try
            {
                var success = await _eventService.ToggleTicketStatusAsync(id, request.TicketTypeId, request.TicketSubType, request.DayIndex);
                if (!success)
                    return BadRequest(new { message = "Greška pri promeni statusa karte" });
                
                return Ok(new { message = "Status karte je uspešno promenjen" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Greška: {ex.Message}" });
            }
        }

        [HttpDelete("{id:length(24)}/delete-ticket")]
        [EventOwner("id")]
        public async Task<IActionResult> DeleteTicket(string id, [FromQuery] string ticketTypeId, [FromQuery] string ticketSubType, [FromQuery] int? dayIndex = null)
        {
            try
            {
                var success = await _eventService.DeleteTicketAsync(id, ticketTypeId, ticketSubType, dayIndex);
                if (!success)
                    return BadRequest(new { message = "Greška pri brisanju karte" });
                
                return Ok(new { message = "Karta je uspešno obrisana" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Greška: {ex.Message}" });
            }
        }
    }

    public class DeactivateTicketRequest
    {
        public string TicketTypeId { get; set; }
        public string TicketSubType { get; set; }
        public int? DayIndex { get; set; }
    }
}