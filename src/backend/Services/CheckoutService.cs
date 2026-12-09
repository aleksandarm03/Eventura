using System.Collections.Concurrent;
using Eventura.API.DTOs;
using Eventura.API.Models;
using MongoDB.Driver;

namespace Eventura.API.Services
{
    public record CheckoutResult(
        bool Success,
        string Message,
        decimal Total = 0,
        List<string>? TicketIds = null,
        List<string>? ReservationIds = null,
        int ResourcesReserved = 0);

    /// <summary>
    /// Plaćanje korpe sa balansa. Cene, popuste i dostupnost određuje server;
    /// iznos koji pošalje klijent služi samo da korisnik ne plati više nego što je video.
    /// </summary>
    public class CheckoutService
    {
        private const string ResourceItem = "resurs";
        private static readonly ConcurrentDictionary<string, SemaphoreSlim> Locks = new();

        private readonly IMongoCollection<User> _users;
        private readonly IMongoCollection<Event> _events;
        private readonly UserService _userService;
        private readonly TicketService _ticketService;
        private readonly CartService _cartService;
        private readonly ResourceReservationService _reservationService;

        public CheckoutService(IMongoDatabase db, UserService userService, TicketService ticketService,
            CartService cartService, ResourceReservationService reservationService)
        {
            _users = db.GetCollection<User>("Users");
            _events = db.GetCollection<Event>("Events");
            _userService = userService;
            _ticketService = ticketService;
            _cartService = cartService;
            _reservationService = reservationService;
        }

        public async Task<CheckoutResult> PayAsync(string userId, PayRequest request)
        {
            // jedno po jedno plaćanje po korisniku, da dupli klik ne potroši balans dva puta
            var gate = Locks.GetOrAdd(userId, _ => new SemaphoreSlim(1, 1));
            await gate.WaitAsync();
            try
            {
                return await PayLockedAsync(userId, request);
            }
            finally
            {
                gate.Release();
            }
        }

        private async Task<CheckoutResult> PayLockedAsync(string userId, PayRequest request)
        {
            var cart = await _cartService.GetCartItemsAsync(userId);
            var extraReservations = request.ResourceReservations ?? new();
            if (cart.Count == 0 && extraReservations.Count == 0)
                return Fail("Korpa je prazna.");

            var events = new Dictionary<string, Event>();
            async Task<Event?> LoadEvent(string id)
            {
                if (events.TryGetValue(id, out var cached)) return cached;
                if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return null;
                var ev = await _events.Find(e => e.Id == id).FirstOrDefaultAsync();
                if (ev != null) events[id] = ev;
                return ev;
            }

            decimal total = 0;
            var ticketItems = new List<CartItemDto>();
            var resources = new List<(string EventId, Resource Resource)>();
            var appliedPromos = new List<PromoCodeApplication>();
            var promoUsage = new Dictionary<string, int>();

            foreach (var item in cart)
            {
                var ev = await LoadEvent(item.EventId);
                if (ev == null)
                    return Fail("Događaj iz korpe više ne postoji.");

                if (item.TipKarte == ResourceItem)
                {
                    var resource = ev.Resursi?.FirstOrDefault(r => r.Id == item.ResursId);
                    var booking = resource?.Rezervacija;
                    if (booking == null || !booking.ZaRezervaciju || booking.Kolicina - booking.Rezervisano < 1)
                        return Fail($"Resurs \"{item.Naziv}\" više nije dostupan.");

                    total += booking.Cena;
                    resources.Add((item.EventId, resource!));
                    continue;
                }

                var type = ev.TipoviUlaznica?.FirstOrDefault(t => t.Tip == item.TipKarte);
                if (type == null || item.Kolicina <= 0)
                    return Fail("Tip karte iz korpe više ne postoji.");

                decimal price = item.Cena;
                int? available = null;
                if (item.TicketCategory == "bundle" && type.BundleKarta != null)
                {
                    price = type.BundleKarta.Cena;
                    available = type.BundleKarta.Aktivna ? type.BundleKarta.Kolicina - type.BundleKarta.BrKupljenihKarata : 0;
                }
                else if (item.TicketCategory == "daily")
                {
                    var day = type.DnevneKarte?.FirstOrDefault(d => d.Dan == item.Dan);
                    if (day == null)
                        return Fail("Dnevna karta iz korpe više ne postoji.");
                    price = day.Cena;
                    available = day.Aktivna ? day.Kolicina - day.BrKupljenihKarata : 0;
                }

                if (available < item.Kolicina)
                    return Fail($"Nema dovoljno karata za \"{ev.Naziv}\". Dostupno: {Math.Max(0, available.Value)}.");

                var line = price * item.Kolicina;
                var discount = 0m;
                var promo = request.AppliedPromoCodes?.FirstOrDefault(p =>
                    p.TipKarte == item.TipKarte && p.TicketType == item.TicketCategory && p.Dan == item.Dan &&
                    p.Datum?.Date == item.Datum?.Date &&
                    ev.PromoKodovi.Any(k => k.Naziv.Equals(p.PromoCode, StringComparison.OrdinalIgnoreCase)));

                if (promo != null && line > 0)
                {
                    var code = ev.PromoKodovi.First(k => k.Naziv.Equals(promo.PromoCode, StringComparison.OrdinalIgnoreCase));
                    var key = $"{ev.Id}/{code.Naziv}";
                    promoUsage[key] = promoUsage.GetValueOrDefault(key) + item.Kolicina;
                    if (!code.Aktivnost || code.DatumDo < DateTime.UtcNow || promoUsage[key] > code.MaxIskoriscenja - code.BrIskoriscenih)
                        return Fail($"Promo kod \"{code.Naziv}\" više ne može da se primeni.");

                    discount = code.TipPopusta.Equals("percent", StringComparison.OrdinalIgnoreCase)
                        ? line * code.Popust / 100m
                        : code.Popust;
                    discount = Math.Clamp(discount, 0, line);
                    appliedPromos.Add(new PromoCodeApplication
                    {
                        PromoCode = code.Naziv,
                        TipKarte = item.TipKarte,
                        TicketType = item.TicketCategory ?? string.Empty,
                        Dan = item.Dan,
                        Datum = item.Datum,
                        Quantity = item.Kolicina
                    });
                }

                total += line - discount;
                ticketItems.Add(new CartItemDto
                {
                    EventId = item.EventId,
                    TipKarte = item.TipKarte,
                    Kolicina = item.Kolicina,
                    Cena = price,
                    TicketCategory = item.TicketCategory,
                    Dan = item.Dan,
                    Datum = item.Datum
                });
            }

            foreach (var reservation in extraReservations)
            {
                var ev = await LoadEvent(reservation.EventId);
                var booking = ev?.Resursi?.FirstOrDefault(r => r.Id == reservation.ResourceId)?.Rezervacija;
                if (booking == null || !booking.ZaRezervaciju || reservation.Quantity <= 0 ||
                    booking.Kolicina - booking.Rezervisano < reservation.Quantity)
                    return Fail("Traženi resurs nije dostupan.");
                total += booking.Cena * reservation.Quantity;
            }

            total = Math.Round(total, 2);

            // dozvoljena razlika pokriva zaokruživanje po karti u mobilnoj aplikaciji
            var tolerance = ticketItems.Sum(i => i.Kolicina) + 1;
            if (total > request.Amount + tolerance)
                return Fail($"Cena se promenila. Ukupno za plaćanje: {total} RSD.");

            if (!await _userService.PayWithBalanceAsync(userId, total))
                return Fail("Nedovoljno sredstava.");

            var ticketIds = new List<string>();
            try
            {
                if (ticketItems.Count > 0)
                {
                    ticketIds = await _ticketService.CreateTicketsFromCartAsync(new CreateTicketsRequest
                    {
                        UserId = userId,
                        TotalAmount = total,
                        AppliedPromoCodes = appliedPromos,
                        CartItems = ticketItems
                    });
                }
            }
            catch (InvalidOperationException ex)
            {
                if (total > 0)
                    await _userService.AddBalanceAsync(userId, total, "Povraćaj: karte nisu mogle da se izdaju");
                return Fail(ex.Message);
            }

            foreach (var (eventId, resource) in resources)
            {
                await _users.UpdateOneAsync(u => u.Id == userId, Builders<User>.Update.Push(u => u.RezervisaniResursi,
                    new User.RezervisanResurs
                    {
                        EventId = eventId,
                        ResursId = resource.Id,
                        Kolicina = 1,
                        Cena = resource.Rezervacija.Cena
                    }));

                var ev = await _events.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                var booked = ev.Resursi.First(r => r.Id == resource.Id).Rezervacija;
                booked.Rezervisano++;
                if (booked.Rezervisano >= booked.Kolicina) booked.ZaRezervaciju = false;
                await _events.ReplaceOneAsync(e => e.Id == eventId, ev);
            }

            var reservationIds = new List<string>();
            foreach (var reservation in extraReservations)
            {
                var result = await _reservationService.CreateReservationAsync(userId, new CreateResourceReservationRequest
                {
                    EventId = reservation.EventId,
                    ResourceId = reservation.ResourceId,
                    DayIndex = reservation.DayIndex,
                    Quantity = reservation.Quantity
                });
                if (result.Success && result.Reservation != null)
                    reservationIds.Add(result.Reservation.Id);
            }

            await _cartService.ClearCartAsync(userId);
            return new CheckoutResult(true, "Plaćanje uspešno.", total, ticketIds, reservationIds, resources.Count);
        }

        private static CheckoutResult Fail(string message) => new(false, message);
    }
}
