using Eventura.API.DTOs;
using Eventura.API.Models;
using MongoDB.Bson;
using MongoDB.Driver;
using System.Text.Json;
using Eventura.API.Enums;
using Eventura.API.Services;
using System.Linq;

namespace Eventura.API.Services
{
    public class TicketService
    {
        private readonly IMongoCollection<Ticket> _ticketsCollection;
        private readonly IMongoCollection<Event> _eventsCollection;
        private readonly IMongoCollection<User> _usersCollection;
        private readonly SignalRNotificationService _signalRNotificationService;
        private readonly NotificationService _notificationService;
        private readonly QRTokenService _qrTokenService;

        public TicketService(IMongoDatabase database, SignalRNotificationService signalRNotificationService, NotificationService notificationService, QRTokenService qrTokenService)
        {
            _ticketsCollection = database.GetCollection<Ticket>("Tickets");
            _eventsCollection = database.GetCollection<Event>("Events");
            _usersCollection = database.GetCollection<User>("Users");
            _signalRNotificationService = signalRNotificationService;
            _notificationService = notificationService;
            _qrTokenService = qrTokenService;
        }

        public async Task<List<TicketDto>> GetAllAsync()
        {
            var tickets = await _ticketsCollection.Find(_ => true).ToListAsync();
            return tickets.Select(t => new TicketDto
            {
                Id = t.Id,
                Tip = t.Tip,
                QrKod = t.QrKod,
                EventId = t.EventId,
                OrganizatorId = t.OrganizatorId,
                PromoKodovi = t.PromoKodovi,
                TipKarte = t.TipKarte,
                NazivEventa = t.NazivEventa,
                DatumEventa = t.DatumEventa,
                Cena = t.Cena,
                DatumKupovine = t.DatumKupovine,
                Aktivna = t.Aktivna,
                Validirana = t.Validirana,
                KupacId = t.KupacId.ToString(),
                // Dodaj nova polja za tip karte
                TicketCategory = t.TicketCategory,
                Dan = t.Dan,
                Datum = t.Datum
            }).ToList();
        }

        public async Task<TicketDto?> GetByIdAsync(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return null;

            var ticket = await _ticketsCollection.Find(t => t.Id == id).FirstOrDefaultAsync();
            if (ticket == null)
                return null;

            return new TicketDto
            {
                Id = ticket.Id,
                Tip = ticket.Tip,
                QrKod = ticket.QrKod,
                EventId = ticket.EventId,
                OrganizatorId = ticket.OrganizatorId,
                PromoKodovi = ticket.PromoKodovi,
                TipKarte = ticket.TipKarte,
                NazivEventa = ticket.NazivEventa,
                DatumEventa = ticket.DatumEventa,
                Cena = ticket.Cena,
                DatumKupovine = ticket.DatumKupovine,
                Aktivna = ticket.Aktivna,
                Validirana = ticket.Validirana,
                KupacId = ticket.KupacId.ToString(),
                // Dodaj nova polja za tip karte
                TicketCategory = ticket.TicketCategory,
                Dan = ticket.Dan,
                Datum = ticket.Datum
            };
        }

        public async Task<List<TicketDto>> GetByUserIdAsync(string userId)
        {
            if (!ObjectId.TryParse(userId, out var userObjId))
            {
                // Nevalidan ID - vrati praznu listu
                return new List<TicketDto>();
            }

            // Prvo pokušaj da uzmeš karte direktno iz korisnikovog profila
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user != null && user.KupljeneKarte != null && user.KupljeneKarte.Count > 0)
            {
                return user.KupljeneKarte
                    .Select(t => new TicketDto
                    {
                        Id = t.Id,
                        Tip = t.Tip,
                        QrKod = t.QrKod,
                        EventId = t.EventId,
                        OrganizatorId = t.OrganizatorId,
                        PromoKodovi = t.PromoKodovi,
                        TipKarte = t.TipKarte,
                        NazivEventa = t.NazivEventa,
                        DatumEventa = t.DatumEventa,
                        Cena = t.Cena,
                        DatumKupovine = t.DatumKupovine,
                        Aktivna = t.Aktivna,
                        Validirana = t.Validirana,
                        KupacId = t.KupacId.ToString(),
                        // Dodaj nova polja za tip karte
                        TicketCategory = t.TicketCategory,
                        Dan = t.Dan,
                        Datum = t.Datum
                    }).ToList();
            }

            // Fallback: ako nema karata u profilu, traži u Tickets kolekciji koristeći ObjectId
            var tickets = await _ticketsCollection.Find(t => t.KupacId == userObjId).ToListAsync();
            return tickets.Select(t => new TicketDto
            {
                Id = t.Id,
                Tip = t.Tip,
                QrKod = t.QrKod,
                EventId = t.EventId,
                OrganizatorId = t.OrganizatorId,
                PromoKodovi = t.PromoKodovi,
                TipKarte = t.TipKarte,
                NazivEventa = t.NazivEventa,
                DatumEventa = t.DatumEventa,
                Cena = t.Cena,
                DatumKupovine = t.DatumKupovine,
                Aktivna = t.Aktivna,
                Validirana = t.Validirana,
                KupacId = t.KupacId.ToString(),
                // Dodaj nova polja za tip karte
                TicketCategory = t.TicketCategory,
                Dan = t.Dan,
                Datum = t.Datum
            }).ToList();
        }

        public async Task CreateAsync(TicketDto newTicket)
        {
            var ticket = new Ticket
            {
                Id = newTicket.Id,
                Tip = newTicket.Tip,
                QrKod = newTicket.QrKod,
                EventId = newTicket.EventId,
                OrganizatorId = newTicket.OrganizatorId,
                PromoKodovi = newTicket.PromoKodovi,
            };

            await _ticketsCollection.InsertOneAsync(ticket);
        }

        public async Task<List<string>> CreateTicketsFromCartAsync(CreateTicketsRequest request)
        {
            if (request.AppliedPromoCodes != null)
            {
                foreach (var promo in request.AppliedPromoCodes)
                {
                    Console.WriteLine($"  Applied Promo Code: {promo}");
                }
            }
            
            if (!ObjectId.TryParse(request.UserId, out var userObjId))
                return new List<string>();

            var createdTicketIds = new List<string>();
            var createdTickets = new List<Ticket>();

            foreach (var cartItem in request.CartItems)
            {
                var eventInfo = await _eventsCollection.Find(e => e.Id == cartItem.EventId).FirstOrDefaultAsync();
                if (eventInfo == null)
                    continue;

                // VALIDACIJA DOSTUPNOSTI: Proveri da li ima dovoljno karata pre kupovine
                var tipUlaznice = eventInfo.TipoviUlaznica?.FirstOrDefault(t => t.Tip == cartItem.TipKarte);
                if (tipUlaznice == null)
                    continue;

                // Automatski odredi tip karte ako nije prosleđen
                var ticketType = cartItem.TicketCategory;
                var dan = cartItem.Dan;
                var datum = cartItem.Datum;
                
                if (string.IsNullOrEmpty(ticketType))
                {
                    if (tipUlaznice.BundleKarta != null)
                    {
                        ticketType = "bundle";
                    }
                    else if (tipUlaznice.DnevneKarte != null && tipUlaznice.DnevneKarte.Count > 0)
                    {
                        ticketType = "daily";
                        // Ako nema dan, uzmi prvi dostupan
                        if (!dan.HasValue && tipUlaznice.DnevneKarte.Count > 0)
                        {
                            dan = tipUlaznice.DnevneKarte[0].Dan;
                            datum = tipUlaznice.DnevneKarte[0].Datum;
                        }
                    }
                    else
                    {
                        ticketType = "legacy";
                    }
                }

                // Proveri dostupnost na osnovu tipa karte
                bool isAvailable = false;
                if (ticketType == "bundle" && tipUlaznice.BundleKarta != null)
                {
                    var availableQuantity = tipUlaznice.BundleKarta.Kolicina - tipUlaznice.BundleKarta.BrKupljenihKarata;
                    isAvailable = availableQuantity >= cartItem.Kolicina;
                    
                    if (!isAvailable)
                    {
                        throw new InvalidOperationException($"Nema dovoljno bundle karata. Dostupno: {availableQuantity}, Traženo: {cartItem.Kolicina}");
                    }
                }
                else if (ticketType == "daily" && dan.HasValue && tipUlaznice.DnevneKarte != null)
                {
                    var dnevnaKarta = tipUlaznice.DnevneKarte.FirstOrDefault(dk => dk.Dan == dan.Value);
                    if (dnevnaKarta != null)
                    {
                        var availableQuantity = dnevnaKarta.Kolicina - dnevnaKarta.BrKupljenihKarata;
                        isAvailable = availableQuantity >= cartItem.Kolicina;
                        
                        if (!isAvailable)
                        {
                            throw new InvalidOperationException($"Nema dovoljno karata za dan {dan}. Dostupno: {availableQuantity}, Traženo: {cartItem.Kolicina}");
                        }
                    }
                    else
                    {
                        throw new InvalidOperationException($"Dan {dan} nije pronađen za tip karte {cartItem.TipKarte}");
                    }
                }
                else if (ticketType == "legacy")
                {
                    // Legacy karte nemaju ograničenje dostupnosti
                    isAvailable = true;
                }
                else
                {
                    throw new InvalidOperationException($"Nepoznat tip karte: {ticketType}");
                }

                if (!isAvailable)
                {
                    throw new InvalidOperationException($"Karte nisu dostupne za kupovinu");
                }

                for (int i = 0; i < cartItem.Kolicina; i++)
                {
                    // Tip karte je već određen u validaciji iznad
                    
                    // Proveri da li se karta kupuje za isti dan - ako jeste, postavi kao aktivnu
                    // Koristi lokalno vreme umesto UTC da izbegnemo timezone probleme
                    var today = DateTime.Now.Date;
                    var isTodayTicket = false;
                    
                    if (ticketType == "daily" && datum.HasValue)
                    {
                        // Za daily karte, proveri da li je datum isti kao danas
                        // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                        var localDatum = datum.Value.ToLocalTime().Date;
                        isTodayTicket = localDatum == today;
                    }
                    else if (ticketType == "bundle")
                    {
                        // Za bundle karte, proveri da li je danas posle početka događaja
                        var localDatumOd = eventInfo.DatumOd.ToLocalTime().Date;
                        isTodayTicket = today >= localDatumOd;
                    }
                    else
                    {
                        // Za legacy karte, proveri da li je danas isti kao datum događaja
                        var localDatumOd = eventInfo.DatumOd.ToLocalTime().Date;
                        isTodayTicket = today == localDatumOd;
                    }

                    var ticket = new Ticket
                    {
                        Id = ObjectId.GenerateNewId().ToString(), // Dodaje ID pre generisanja QR koda
                        Tip = TicketType.REGULAR,
                        EventId = cartItem.EventId,
                        OrganizatorId = !string.IsNullOrEmpty(eventInfo.OrganizatorId) ? eventInfo.OrganizatorId : null,
                        KupacId = userObjId,
                        Cena = cartItem.Cena,
                        DatumKupovine = DateTime.UtcNow,
                        // Ako se karta kupuje za isti dan, postavi kao aktivnu
                        Aktivna = isTodayTicket,
                        TipKarte = cartItem.TipKarte,
                        NazivEventa = eventInfo.Naziv,
                        // Postavi ispravan datum na osnovu tipa karte
                        DatumEventa = ticketType == "daily" && datum.HasValue ? datum.Value : eventInfo.DatumOd,
                        // Dodaj nova polja za tip karte
                        TicketCategory = ticketType,
                        Dan = dan,
                        Datum = datum,
                        PromoKodovi = request.AppliedPromoCodes?
                            .Where(p => p.TipKarte == cartItem.TipKarte && 
                                       p.TicketType == ticketType && 
                                       p.Dan == dan && 
                                       p.Datum == datum)
                            .Select(p => p.PromoCode).ToList() ?? new List<string>()
                    };

                    ticket.QrKod = GenerateQrCode(ticket); 
                    await _ticketsCollection.InsertOneAsync(ticket);

                    createdTicketIds.Add(ticket.Id);
                    createdTickets.Add(ticket);
                }

                var tipIndex = GetTipUlazniceIndex(eventInfo, cartItem.TipKarte);
                var update = Builders<Event>.Update.Inc($"TipoviUlaznica.{tipIndex}.BrKupljenihKarata", cartItem.Kolicina);
                await _eventsCollection.UpdateOneAsync(e => e.Id == cartItem.EventId, update);

            }

            // Povećaj BrIskoriscenih za primenjene promo kodove
            if (request.AppliedPromoCodes != null && request.AppliedPromoCodes.Count > 0)
            {
                // Grupišemo promo kodove po eventId da izbegnemo duplikate
                var promosByEvent = request.AppliedPromoCodes
                    .GroupBy(p => p.PromoCode)
                    .Select(g => g.First()) // Uzmi prvi iz grupe da izbegneš duplikate
                    .ToList();

                foreach (var promoApplication in promosByEvent)
                {
                    // Pronađi eventId za ovaj promo kod iz cartItems
                    var eventIdForPromo = request.CartItems
                        .Where(ci => request.AppliedPromoCodes.Any(ap => 
                            ap.PromoCode == promoApplication.PromoCode &&
                            ap.TipKarte == ci.TipKarte &&
                            ap.TicketType == ci.TicketCategory &&
                            ap.Dan == ci.Dan &&
                            ap.Datum == ci.Datum))
                        .Select(ci => ci.EventId)
                        .FirstOrDefault();

                    if (!string.IsNullOrEmpty(eventIdForPromo))
                    {
                        // Koristi MongoDB regex za case-insensitive poređenje
                        var promoFilter = Builders<Event>.Filter.And(
                            Builders<Event>.Filter.Eq(e => e.Id, eventIdForPromo),
                            Builders<Event>.Filter.ElemMatch(e => e.PromoKodovi,
                                pk => pk.Naziv.ToLower() == promoApplication.PromoCode.ToLower())
                        );
                        var promoUpdate = Builders<Event>.Update.Inc("PromoKodovi.$.BrIskoriscenih", promoApplication.Quantity);
                        var updateResult = await _eventsCollection.UpdateOneAsync(promoFilter, promoUpdate);
                    }
                }
            }

            // Dodaj kupljene karte u korisnikov profil
            var userUpdate = Builders<User>.Update.PushEach(u => u.KupljeneKarte, createdTickets);
            await _usersCollection.UpdateOneAsync(u => u.Id == request.UserId, userUpdate);
            // Pošalji SignalR notifikacije o uspešnoj kupovini – po događaju
            if (createdTickets.Count > 0)
            {
                var ticketsByEvent = createdTickets
                    .GroupBy(t => new { t.EventId, t.NazivEventa })
                    .Select(g => new { g.Key.EventId, g.Key.NazivEventa, Quantity = g.Count() })
                    .ToList();

                foreach (var group in ticketsByEvent)
                {
                    await _signalRNotificationService.SendTicketConfirmationAsync(
                        request.UserId,
                        group.NazivEventa,
                        ticketType: string.Empty,
                        quantity: group.Quantity
                    );

                    // Sačuvaj notifikaciju u bazi 
                    try
                    {
                        await _notificationService.CreateTicketConfirmationNotificationAsync(
                            request.UserId,
                            group.EventId,
                            group.NazivEventa,
                            ticketType: string.Empty,
                            quantity: group.Quantity
                        );
                    }
                    catch (Exception ex)
                    {
                        // Loguj grešku ali ne prekini proces
                        Console.WriteLine($"Greška pri čuvanju notifikacije u bazi: {ex.Message}");
                    }

                    // Kratka pauza da se toasti ne preklapaju
                    await Task.Delay(800);
                }
                
                // Automatski ažuriraj broj kupljenih karata za sve događaje u korpi
                var uniqueEventIds = request.CartItems.Select(ci => ci.EventId).Distinct();
                foreach (var eventId in uniqueEventIds)
                {
                    try
                    {
                        // Pozovi EventService da ažurira broj kupljenih karata
                        var eventService = new EventService(_eventsCollection.Database, null, null);
                        await eventService.CalculatePurchasedTicketsAsync(eventId);
                    }
                    catch (Exception ex)
                    {
                        // Loguj grešku ali ne prekini proces
                        Console.WriteLine($"Greška pri automatskom ažuriranju broja kupljenih karata za događaj {eventId}: {ex.Message}");
                    }
                }
            }
            return createdTicketIds;
        }

        private int GetTipUlazniceIndex(Event eventInfo, string tipKarte)
        {
            for (int i = 0; i < eventInfo.TipoviUlaznica.Count; i++)
            {
                if (eventInfo.TipoviUlaznica[i].Tip == tipKarte)
                    return i;
            }
            return 0; // fallback
        }

        private string GenerateQrCode(Ticket ticket)
        {
            var payload = new
            {
                ticketId = ticket.Id,
                eventId = ticket.EventId,
                iat = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
            };
            return _qrTokenService.GenerateToken(payload);
        }

        public async Task UpdateAsync(string id, TicketDto updatedTicket)
        {
            var filter = Builders<Ticket>.Filter.Eq(t => t.Id, id);
            var update = Builders<Ticket>.Update
                .Set(t => t.Tip, updatedTicket.Tip)
                .Set(t => t.QrKod, updatedTicket.QrKod)
                .Set(t => t.EventId, updatedTicket.EventId)
                .Set(t => t.OrganizatorId, updatedTicket.OrganizatorId)
                .Set(t => t.Cena, updatedTicket.Cena)
                .Set(t => t.DatumKupovine, updatedTicket.DatumKupovine)
                .Set(t => t.Aktivna, updatedTicket.Aktivna)
                .Set(t => t.TipKarte, updatedTicket.TipKarte)
                .Set(t => t.NazivEventa, updatedTicket.NazivEventa)
                .Set(t => t.DatumEventa, updatedTicket.DatumEventa)
                .Set(t => t.PromoKodovi, updatedTicket.PromoKodovi);


            await _ticketsCollection.UpdateOneAsync(filter, update);
        }

        public async Task DeleteAsync(string id) =>
            await _ticketsCollection.DeleteOneAsync(t => t.Id == id);

        public async Task UpdateExpiredTicketsAsync()
        {
            // Koristi lokalno vreme umesto UTC da izbegnemo timezone probleme
            var now = DateTime.Now;
            var tickets = await _ticketsCollection.Find(t => t.Aktivna == true).ToListAsync();
            
            foreach (var ticket in tickets)
            {
                bool shouldExpire = false;
                
                // Za bundle karte - proveri da li je trenutni datum posle datumDo događaja
                if (ticket.TicketCategory == "bundle")
                {
                    // Dohvati događaj da vidimo datumDo
                    var database = GetDatabase();
                    var eventsCol = database.GetCollection<Event>("Events");
                    var ev = await eventsCol.Find(e => e.Id == ticket.EventId).FirstOrDefaultAsync();
                    
                    if (ev != null)
                    {
                        // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                        var datumDo = ev.DatumDo.ToLocalTime().Date;
                        var nowDate = now.Date;
                        shouldExpire = nowDate > datumDo;
                    }
                }
                // Za dnevne karte - proveri da li je trenutni datum posle datuma karte
                else if (ticket.TicketCategory == "daily" && ticket.Datum.HasValue)
                {
                    // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                    var ticketDate = ticket.Datum.Value.ToLocalTime().Date;
                    var nowDate = now.Date;
                    shouldExpire = nowDate > ticketDate;
                }
                // Za legacy karte - proveri da li je trenutni datum posle datuma događaja
                else
                {
                    // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                    var eventDate = ticket.DatumEventa.ToLocalTime().Date;
                    var nowDate = now.Date;
                    shouldExpire = nowDate > eventDate;
                }
                
                if (shouldExpire)
                {
                    var filter = Builders<Ticket>.Filter.Eq(t => t.Id, ticket.Id);
                    var update = Builders<Ticket>.Update.Set(t => t.Aktivna, false);
                    await _ticketsCollection.UpdateOneAsync(filter, update);
                }
            }
        }

        public async Task UpdateExpiredTicketsInUserProfilesAsync()
        {
            var users = await _usersCollection.Find(_ => true).ToListAsync();
            // Koristi lokalno vreme umesto UTC da izbegnemo timezone probleme
            var now = DateTime.Now;

            foreach (var user in users)
            {
                if (user.KupljeneKarte != null && user.KupljeneKarte.Count > 0)
                {
                    var updatedTickets = new List<Ticket>();
                    
                    foreach (var ticket in user.KupljeneKarte)
                    {
                        bool shouldExpire = false;
                        
                        // Za bundle karte - proveri da li je trenutni datum posle datumDo događaja
                        if (ticket.TicketCategory == "bundle")
                        {
                            // Dohvati događaj da vidimo datumDo
                            var database = GetDatabase();
                            var eventsCol = database.GetCollection<Event>("Events");
                            var ev = await eventsCol.Find(e => e.Id == ticket.EventId).FirstOrDefaultAsync();
                            
                            if (ev != null)
                            {
                                // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                                var datumDo = ev.DatumDo.ToLocalTime().Date;
                                var nowDate = now.Date;
                                shouldExpire = nowDate > datumDo;
                            }
                        }
                        // Za dnevne karte - proveri da li je trenutni datum posle datuma karte
                        else if (ticket.TicketCategory == "daily" && ticket.Datum.HasValue)
                        {
                            // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                            var ticketDate = ticket.Datum.Value.ToLocalTime().Date;
                            var nowDate = now.Date;
                            shouldExpire = nowDate > ticketDate;
                        }
                        // Za legacy karte - proveri da li je trenutni datum posle datuma događaja
                        else
                        {
                            // Konvertuj UTC datum nazad u lokalno vreme za poređenje
                            var eventDate = ticket.DatumEventa.ToLocalTime().Date;
                            var nowDate = now.Date;
                            shouldExpire = nowDate > eventDate;
                        }
                        
                        if (shouldExpire)
                        {
                            ticket.Aktivna = false;
                            // Resetuj validaciju kada karta istekne
                            ticket.Validirana = false;
                        }
                        
                        updatedTickets.Add(ticket);
                    }

                    var filter = Builders<User>.Filter.Eq(u => u.Id, user.Id);
                    var update = Builders<User>.Update.Set(u => u.KupljeneKarte, updatedTickets);
                    await _usersCollection.UpdateOneAsync(filter, update);
                }
            }
        }

        public async Task<List<TicketDto>> GetByEventIdAsync(string eventId)
        {
            var tickets = await _ticketsCollection.Find(t => t.EventId == eventId).ToListAsync();
            return tickets.Select(t => new TicketDto
            {
                Id = t.Id,
                Tip = t.Tip,
                QrKod = t.QrKod,
                EventId = t.EventId,
                OrganizatorId = t.OrganizatorId,
                Cena = t.Cena,
                PromoKodovi = t.PromoKodovi,
                TipKarte = t.TipKarte,
                NazivEventa = t.NazivEventa,
                DatumEventa = t.DatumEventa,
                DatumKupovine = t.DatumKupovine,
                Aktivna = t.Aktivna,
                Validirana = t.Validirana,
                KupacId = t.KupacId.ToString(),
                // Dodaj nova polja za tip karte
                TicketCategory = t.TicketCategory,
                Dan = t.Dan,
                Datum = t.Datum
            }).ToList();
        }

        // Stara metoda uklonjena – koristimo verify/check-in flow u kontroleru

        // Metoda za pristup bazi podataka (potrebna za TicketController)
        public IMongoDatabase GetDatabase()
        {
            return _ticketsCollection.Database;
        }

        // Nova metoda za ažuriranje User modela kada se validira karta
        public async Task UpdateTicketValidationInUserProfileAsync(string ticketId, bool validirana)
        {
            // Ažuriraj karte u svim korisničkim profilima koji imaju ovu kartu
            var filter = Builders<User>.Filter.ElemMatch(u => u.KupljeneKarte, t => t.Id == ticketId);
            var update = Builders<User>.Update.Set("KupljeneKarte.$.Validirana", validirana);
            
            await _usersCollection.UpdateManyAsync(filter, update);
        }
    }
}
