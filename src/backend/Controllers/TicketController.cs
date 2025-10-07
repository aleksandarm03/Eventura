using Microsoft.AspNetCore.Mvc;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using MongoDB.Driver;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TicketController : ControllerBase
    {
        private readonly TicketService _ticketService;
        private readonly QRTokenService _qrTokenService;
        private readonly SignalRNotificationService _signalRNotificationService;

        public TicketController(TicketService ticketService, QRTokenService qrTokenService, SignalRNotificationService signalRNotificationService)
        {
            _ticketService = ticketService;
            _qrTokenService = qrTokenService;
            _signalRNotificationService = signalRNotificationService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<List<TicketDto>>> GetAll() =>
            await _ticketService.GetAllAsync();

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<TicketDto>> Get(string id)
        {
            var ticket = await _ticketService.GetByIdAsync(id);
            if (ticket is null)
                return NotFound();
            return ticket;
        }

        [HttpGet("my-tickets")]
        [Authorize]
        public async Task<ActionResult<List<TicketDto>>> GetMyTickets()
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            try
            {
                // Prvo ažuriraj istekle karte
                await _ticketService.UpdateExpiredTicketsAsync();
                await _ticketService.UpdateExpiredTicketsInUserProfilesAsync();
                
                // Zatim vrati ažurirane karte
                var tickets = await _ticketService.GetByUserIdAsync(userId);
                return tickets;
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Greška pri učitavanju karata", error = ex.Message });
            }
        }

        [HttpPost("create-from-cart")]
        [Authorize]
        public async Task<ActionResult<List<string>>> CreateFromCart(CreateTicketsRequest request)
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            // Proveri da li korisnik pokušava da kreira karte za sebe
            if (request.UserId != userId)
                return Forbid();

            try
            {
                var ticketIds = await _ticketService.CreateTicketsFromCartAsync(request);
                return Ok(new { message = "Karte uspešno kreirane", ticketIds });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Greška pri kreiranju karata", error = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Create(TicketDto newTicket)
        {
            await _ticketService.CreateAsync(newTicket);
            return CreatedAtAction(nameof(Get), new { id = newTicket.Id }, newTicket);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, TicketDto updatedTicket)
        {
            var existing = await _ticketService.GetByIdAsync(id);
            if (existing is null)
                return NotFound();

            updatedTicket.Id = id;
            await _ticketService.UpdateAsync(id, updatedTicket);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var existing = await _ticketService.GetByIdAsync(id);
            if (existing is null)
                return NotFound();

            await _ticketService.DeleteAsync(id);
            return NoContent();
        }

        [HttpPost("update-expired")]
        [Authorize]
        public async Task<IActionResult> UpdateExpiredTickets()
        {
            try
            {
                await _ticketService.UpdateExpiredTicketsAsync();
                await _ticketService.UpdateExpiredTicketsInUserProfilesAsync();
                return Ok(new { message = "Istekle karte su ažurirane" });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Greška pri ažuriranju isteklih karata", error = ex.Message });
            }
        }

        [HttpGet("event-tickets/{eventId}")]
        public async Task<ActionResult<List<TicketDto>>> GetByEventId(string eventId)
        {
            try
            {
                var tickets = await _ticketService.GetByEventIdAsync(eventId);
                return Ok(tickets);
            }
            catch (Exception ex)
            {
                // Log grešku ali vrati prazan niz umesto 404
    
                return Ok(new List<TicketDto>());
            }
        }

        [HttpGet("event-promo-usage/{eventId}")]
        public async Task<ActionResult<Dictionary<string, int>>> GetPromoCodeUsage(string eventId)
        {
            try
            {
                Console.WriteLine($"DEBUG: GetPromoCodeUsage pozvan za eventId: {eventId}");
                
                // Koristimo novu logiku - čitamo iz Users.KupljeneKarte.PromoKodovi
                var database = _ticketService.GetDatabase();
                var usersCollection = database.GetCollection<User>("Users");
                
                // Filtriraj korisnike koji imaju kupljene karte za ovaj događaj
                var filter = Builders<User>.Filter.ElemMatch(u => u.KupljeneKarte, 
                    ticket => ticket.EventId == eventId);
                
                var users = await usersCollection.Find(filter).ToListAsync();
                Console.WriteLine($"DEBUG: Pronađeno {users.Count} korisnika sa kupljenim kartama za događaj {eventId}");
                
                // Računamo koliko se puta koristi svaki promo kod
                var promoUsage = new Dictionary<string, int>();
                
                foreach (var user in users)
                {
                    if (user.KupljeneKarte != null)
                    {
                        
                        foreach (var kupljenaKarta in user.KupljeneKarte)
                        {
                            // Proveri da li je karta za ovaj događaj
                            if (kupljenaKarta.EventId == eventId && kupljenaKarta.PromoKodovi != null)
                            {
                                
                                foreach (var promoKod in kupljenaKarta.PromoKodovi)
                                {
                                    
                                    // Koristi tačan naziv promo koda kako je čuvan u bazi
                                    var exactPromoKod = promoKod;
                                    
                                    if (promoUsage.ContainsKey(exactPromoKod))
                                    {
                                        promoUsage[exactPromoKod]++;
                                    }
                                    else
                                    {
                                        promoUsage[exactPromoKod] = 1;
                                    }
                                }
                            }
                        }
                    }
                }
                
                return Ok(promoUsage);
            }
            catch (Exception ex)
            {
                return Ok(new Dictionary<string, int>());
            }
        }

        // Stari endpoint za validaciju uklonjen u korist QR verify/check-in flow-a

        public class QrPayload
        {
            public string ticketId { get; set; }
            public string eventId { get; set; }
            public long iat { get; set; }
            public long? exp { get; set; }
        }

        [HttpGet("qr/verify")]
        public async Task<IActionResult> VerifyQr([FromQuery] string token)
        {
            if (!_qrTokenService.TryValidateToken<QrPayload>(token, out var payload) || payload == null)
                return BadRequest(new { status = "invalid", message = "Nevažeći QR token" });

            var ticket = await _ticketService.GetByIdAsync(payload.ticketId);
            if (ticket == null)
                return NotFound(new { status = "invalid", message = "Karta ne postoji" });
            if (ticket.EventId != payload.eventId)
                return BadRequest(new { status = "invalid", message = "Karta ne pripada ovom događaju" });
            if (!ticket.Aktivna)
                return BadRequest(new { status = "invalid", message = "Karta nije aktivna" });

            // Map status used/valid from Validirana
            if (ticket.Validirana)
                return Ok(new { status = "used", message = "Karta je već iskorišćena", eventTitle = ticket.NazivEventa, ticketType = ticket.TipKarte });

            return Ok(new { status = "valid", message = "Karta je važeća", eventTitle = ticket.NazivEventa, ticketType = ticket.TipKarte });
        }

        public class CheckInRequest
        {
            public string token { get; set; }
        }

        [HttpPost("qr/check-in")]
        [Authorize]
        public async Task<IActionResult> CheckIn([FromBody] CheckInRequest request)
        {
            if (!_qrTokenService.TryValidateToken<QrPayload>(request.token, out var payload) || payload == null)
                return BadRequest(new { status = "invalid", message = "Nevažeći QR token" });

            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var ticket = await _ticketService.GetByIdAsync(payload.ticketId);
            if (ticket == null)
            {
                Console.WriteLine($"❌ Ticket not found - TicketId: {payload.ticketId}");
                return NotFound(new { status = "invalid", message = "Karta ne postoji" });
            }
            if (ticket.EventId != payload.eventId)
            {
                Console.WriteLine($"❌ Ticket event mismatch - TicketEventId: {ticket.EventId}, PayloadEventId: {payload.eventId}");
                return BadRequest(new { status = "invalid", message = "Ova karta nije za vaš događaj" });
            }
            
            Console.WriteLine($"🔍 Found ticket - Id: {ticket.Id}, EventId: {ticket.EventId}, TicketCategory: {ticket.TicketCategory}, Aktivna: {ticket.Aktivna}, Validirana: {ticket.Validirana}");

            // Provera da je korisnik organizator tog eventa
            if (ticket.OrganizatorId != userId)
            {
                // Fallback: proveri organizatora sa samog eventa ako karta nema popunjeno
                var databaseForEvent = _ticketService.GetDatabase();
                var eventsCol = databaseForEvent.GetCollection<Event>("Events");
                var ev = await eventsCol.Find(e => e.Id == ticket.EventId).FirstOrDefaultAsync();
                var organizerFromEvent = ev?.OrganizatorId;
                if (organizerFromEvent != userId)
                    return StatusCode(403, new { status = "forbidden", message = "Niste organizator ovog događaja" });
            }

            if (!ticket.Aktivna)
            {
                Console.WriteLine($"❌ Ticket not active - TicketId: {ticket.Id}, Aktivna: {ticket.Aktivna}");
                return BadRequest(new { status = "invalid", message = "Karta nije aktivna" });
            }

            // Proveri da li je karta u važećem vremenskom opsegu
            // Koristi lokalno vreme umesto UTC da izbegnemo timezone probleme
            var now = DateTime.Now;
            var isTicketValid = false;
            var validationMessage = "";

            Console.WriteLine($"🔍 Ticket Validation Debug - TicketId: {ticket.Id}, TicketCategory: {ticket.TicketCategory}, DatumEventa: {ticket.DatumEventa}, Datum: {ticket.Datum}, Now: {now}");

            // Za bundle karte - proveri da li je trenutni datum u opsegu događaja
            if (ticket.TicketCategory == "bundle")
            {
                // Dohvati događaj da vidimo datumOd i datumDo
                var databaseForEvent = _ticketService.GetDatabase();
                var eventsCol = databaseForEvent.GetCollection<Event>("Events");
                var ev = await eventsCol.Find(e => e.Id == ticket.EventId).FirstOrDefaultAsync();
                
                if (ev != null)
                {
                    // Konvertuj UTC datume nazad u lokalno vreme za poređenje
                    var datumOd = ev.DatumOd.ToLocalTime().Date;
                    var datumDo = ev.DatumDo.ToLocalTime().Date;
                    var nowDate = now.Date;
                    
                    Console.WriteLine($"🔍 Bundle Debug - DatumOd: {ev.DatumOd} -> {datumOd}, DatumDo: {ev.DatumDo} -> {datumDo}, Now: {now} -> {nowDate}");
                    
                    if (nowDate >= datumOd && nowDate <= datumDo)
                    {
                        isTicketValid = true;
                        Console.WriteLine($"✅ Bundle ticket is valid - nowDate ({nowDate}) is between {datumOd} and {datumDo}");
                    }
                    else if (nowDate < datumOd)
                    {
                        validationMessage = "Karta nije još aktivna - događaj još nije počeo";
                        Console.WriteLine($"❌ Bundle ticket too early - nowDate ({nowDate}) < datumOd ({datumOd})");
                    }
                    else
                    {
                        validationMessage = "Karta je istekla - događaj je završen";
                        Console.WriteLine($"❌ Bundle ticket expired - nowDate ({nowDate}) > datumDo ({datumDo})");
                    }
                }
                else
                {
                    validationMessage = "Događaj nije pronađen";
                    Console.WriteLine($"❌ Event not found for ticket {ticket.Id}");
                }
            }
            // Za dnevne karte - proveri da li je trenutni datum isti kao datum karte
            else if (ticket.TicketCategory == "daily" && ticket.Datum.HasValue)
            {
                // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                var ticketDate = ticket.Datum.Value.ToLocalTime().Date;
                var nowDate = now.Date;
                
                Console.WriteLine($"🔍 Daily Debug - TicketDate: {ticket.Datum.Value} -> {ticketDate}, Now: {now} -> {nowDate}");
                
                if (nowDate == ticketDate)
                {
                    isTicketValid = true;
                    Console.WriteLine($"✅ Daily ticket is valid - nowDate ({nowDate}) == ticketDate ({ticketDate})");
                }
                else if (nowDate < ticketDate)
                {
                    validationMessage = "Karta nije još aktivna - važi za drugi dan";
                    Console.WriteLine($"❌ Daily ticket too early - nowDate ({nowDate}) < ticketDate ({ticketDate})");
                }
                else
                {
                    validationMessage = "Karta je istekla - važila je za prošli dan";
                    Console.WriteLine($"❌ Daily ticket expired - nowDate ({nowDate}) > ticketDate ({ticketDate})");
                }
            }
            // Za legacy karte - proveri da li je trenutni datum isti kao datum događaja
            else
            {
                // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                var eventDate = ticket.DatumEventa.ToLocalTime().Date;
                var nowDate = now.Date;
                
                Console.WriteLine($"🔍 Legacy Debug - EventDate: {ticket.DatumEventa} -> {eventDate}, Now: {now} -> {nowDate}");
                
                if (nowDate == eventDate)
                {
                    isTicketValid = true;
                    Console.WriteLine($"✅ Legacy ticket is valid - nowDate ({nowDate}) == eventDate ({eventDate})");
                }
                else if (nowDate < eventDate)
                {
                    validationMessage = "Karta nije još aktivna - događaj još nije počeo";
                    Console.WriteLine($"❌ Legacy ticket too early - nowDate ({nowDate}) < eventDate ({eventDate})");
                }
                else
                {
                    validationMessage = "Karta je istekla - događaj je završen";
                    Console.WriteLine($"❌ Legacy ticket expired - nowDate ({nowDate}) > eventDate ({eventDate})");
                }
            }

            if (!isTicketValid)
            {
                return BadRequest(new { status = "invalid", message = validationMessage });
            }

            // Idempotentno označi kao validirano (bez upotrebe stare metode)
            if (ticket.Validirana)
                return Ok(new { status = "used", message = "Karta je već skenirana." });

            var update = Builders<Ticket>.Update.Set(t => t.Validirana, true);
            var databaseForTickets = _ticketService.GetDatabase();
            var tickets = databaseForTickets.GetCollection<Ticket>("Tickets");
            await tickets.UpdateOneAsync(t => t.Id == ticket.Id, update);

            // Ažuriraj i User model da reflektuje validaciju karte
            await _ticketService.UpdateTicketValidationInUserProfileAsync(ticket.Id, true);

            // Pošalji SignalR notifikaciju kupcu ulaznice da je uspešno check-inovan
            try
            {
                await _signalRNotificationService.SendSuccessNotificationAsync(
                    ticket.KupacId,
                    "Validacija karte",
                    "Vaša karta je uspešno validirana na ulazu",
                    new { ticketId = ticket.Id, eventId = ticket.EventId }
                );
            }
            catch { }

            return Ok(new { status = "checked_in", message = "Uspešna validacija karte." });
        }
    }
}