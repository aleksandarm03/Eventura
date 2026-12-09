using Eventura.API.Infrastructure;
using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Driver;
public class CartService
{
    private readonly IMongoCollection<User> _usersCollection;
    private readonly IMongoCollection<Event> _eventsCollection;

    public CartService(IMongoDatabase db)
    {
        _usersCollection = db.GetCollection<User>("Users");
        _eventsCollection = db.GetCollection<Event>("Events");
    }
        //po idu korisnika vraca korpu
        public async Task<List<User.CartItem>> GetCartAsync(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user?.Korpa ?? new List<User.CartItem>();
        }

        //dodavanje u korpu
        public async Task<bool> AddToCartAsync(string userId, CartItemDto item)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || item.Kolicina <= 0)
                return false;

            // Validacija događaja
            var eventDoc = await _eventsCollection.Find(e => e.Id == item.EventId).FirstOrDefaultAsync();
            if (eventDoc == null)
                return false;

            // Validacija tipa karte
            var tipKarte = eventDoc.TipoviUlaznica.FirstOrDefault(t => t.Tip == item.TipKarte);
            if (tipKarte == null)
                return false;

            // Automatski odredi tip karte ako nije prosleđen
            var ticketType = item.TicketCategory ?? item.TicketType;
            var dan = item.Dan;
            var datum = item.Datum;
            
            if (string.IsNullOrEmpty(ticketType))
            {
                // Ako je eksplicitno prosleđen dan/datum, tretiraj kao daily
                if (dan.HasValue || datum.HasValue)
                {
                    ticketType = "daily";
                }
                else if (tipKarte.DnevneKarte != null && tipKarte.DnevneKarte.Count > 0)
                {
                    ticketType = "daily";
                }
                else if (tipKarte.BundleKarta != null)
                {
                    ticketType = "bundle";
                    // Ako nema dan, uzmi prvi dostupan
                    if (!dan.HasValue && tipKarte.DnevneKarte.Count > 0)
                    {
                        dan = tipKarte.DnevneKarte[0].Dan;
                        datum = tipKarte.DnevneKarte[0].Datum;
                    }
                }
                else
                {
                    // Ako nema ni bundle ni daily, koristi legacy kao fallback
                    ticketType = "legacy";
                }
            }
            else
            {
                // Ako je ticketType prosleđen, proveri da li treba da se postavi dan i datum
                if (ticketType == "daily" && !dan.HasValue && tipKarte.DnevneKarte != null && tipKarte.DnevneKarte.Count > 0)
                {
                    // Ako je daily karta ali nema dan, uzmi prvi dostupan
                    dan = tipKarte.DnevneKarte[0].Dan;
                    datum = tipKarte.DnevneKarte[0].Datum;
                }
            }

            // Ako je bundle karta, ne smemo nositi dan/datum
            if (ticketType == "bundle")
            {
                dan = null;
                datum = null;
            }

            // Računamo ukupnu dostupnu količinu i cenu iz bundle i dnevnih karata
            var ukupnaKolicina = 0;
            var ukupnaCena = 0m;
            var ukupnoKupljenih = 0;

            // Prvo postavi cenu na osnovu ticketType
            if (ticketType == "bundle" && tipKarte.BundleKarta != null)
            {
                ukupnaKolicina = tipKarte.BundleKarta.Kolicina;
                ukupnaCena = tipKarte.BundleKarta.Cena;
                ukupnoKupljenih = tipKarte.BundleKarta.BrKupljenihKarata;
            }
            else if (ticketType == "daily" && tipKarte.DnevneKarte != null && tipKarte.DnevneKarte.Count > 0)
            {
                if (dan.HasValue)
                {
                    var dnevnaKarta = tipKarte.DnevneKarte.FirstOrDefault(dk => dk.Dan == dan.Value);
                    if (dnevnaKarta != null)
                    {
                        // Normalizuj dan/datum na vrednosti iz dokumenta događaja
                        dan = dnevnaKarta.Dan;
                        datum = dnevnaKarta.Datum;

                        ukupnaKolicina = dnevnaKarta.Kolicina;
                        ukupnaCena = dnevnaKarta.Cena;
                        ukupnoKupljenih = dnevnaKarta.BrKupljenihKarata;
                    }
                }
                else
                {
                    // Ako nije specificiran dan, uzmi ukupno za sve dane
                    ukupnaKolicina = tipKarte.DnevneKarte.Sum(dk => dk.Kolicina);
                    ukupnaCena = tipKarte.DnevneKarte.First().Cena;
                    ukupnoKupljenih = tipKarte.DnevneKarte.Sum(dk => dk.BrKupljenihKarata);
                }
            }
            else if (ticketType == "legacy")
            {
                // Legacy karte nemaju BrKupljenihKarata polje, tako da je ukupnoKupljenih = 0
                // Za legacy karte, ne možemo da validiramo dostupnost jer nemamo informacije o količini
                // Stoga ćemo dozvoliti dodavanje u korpu bez validacije
                ukupnaKolicina = int.MaxValue; // Dozvoli bilo koju količinu
                ukupnaCena = 0; // cena iz zahteva se ne prihvata
                ukupnoKupljenih = 0;
            }
            else
            {
                // Fallback logika za slučaj da ticketType nije pravilno postavljen
                if (tipKarte.BundleKarta != null)
                {
                    ukupnaKolicina += tipKarte.BundleKarta.Kolicina;
                    ukupnaCena = tipKarte.BundleKarta.Cena;
                    ukupnoKupljenih += tipKarte.BundleKarta.BrKupljenihKarata;
                }

                if (tipKarte.DnevneKarte != null && tipKarte.DnevneKarte.Count > 0)
                {
                    ukupnaKolicina += tipKarte.DnevneKarte.Sum(dk => dk.Kolicina);
                    ukupnaCena = tipKarte.DnevneKarte.First().Cena;
                    ukupnoKupljenih += tipKarte.DnevneKarte.Sum(dk => dk.BrKupljenihKarata);
                }
            }

            // Validacija dostupnosti karata - računamo dostupne karte kao ukupnaKolicina - ukupnoKupljenih
            var dostupneKarte = ukupnaKolicina - ukupnoKupljenih;
            if (item.Kolicina > dostupneKarte)
                    return false;

            // Provera duplikata - uzima u obzir EventId, TipKarte, TicketCategory, Dan i Datum
            var existing = user.Korpa.FirstOrDefault(c => 
                c.EventId == item.EventId && 
                c.TipKarte == item.TipKarte &&
                c.TicketCategory == ticketType &&
                // Za dnevne karte, proveri dan i calendar date (ignoriši vreme)
                (ticketType != "daily" || 
                 (
                    c.Dan == dan && 
                    (
                        (!c.Datum.HasValue && !datum.HasValue) ||
                        (c.Datum.HasValue && datum.HasValue && c.Datum.Value.Date == datum.Value.Date)
                    )
                 ))
            );

            if (existing != null)
            {
                if ((item.Kolicina+existing.Kolicina) > dostupneKarte)
                    return false;

                // Dodavanje u korpu (ako postoji)
                existing.Kolicina += item.Kolicina;
                
                // Ažuriraj nova polja ako postoje ili ako nisu postavljena
                if (item.TicketCategory != null || string.IsNullOrEmpty(existing.TicketCategory))
                    existing.TicketCategory = ticketType;
                if (item.Dan.HasValue || !existing.Dan.HasValue)
                    existing.Dan = dan;
                if (item.Datum.HasValue || !existing.Datum.HasValue)
                    existing.Datum = datum;
            }
            else
            {
                user.Korpa.Add(new User.CartItem
                {
                    EventId = item.EventId,
                    TipKarte = item.TipKarte,
                    Kolicina = item.Kolicina,
                    NazivDogadjaja = eventDoc.Naziv,
                    BannerSlika = eventDoc.Slike != null && eventDoc.Slike.Count > 0 ? eventDoc.Slike[0].Base64 : string.Empty,
                    Cena = ukupnaCena,
                    // Dodaj nova polja za tip karte
                    TicketCategory = ticketType,
                    Dan = dan,
                    Datum = datum
                });
            }

            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);

            // NE ažuriraj broj kupljenih karata ovde - to se radi tek nakon stvarne kupovine
            // Karte u korpi nisu kupljene, samo su "rezervisane"

            return true;
        }

        //obrise ceo item
        public async Task<bool> RemoveFromCartAsync(string userId, string eventId, string tipKarte, 
            string? ticketCategory = null, int? dan = null, DateTime? datum = null)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null)
                return false;
            
            // Koristi iste kriterijume kao i za dodavanje
            var itemsToRemove = user.Korpa.Where(ci => 
                ci.EventId == eventId && 
                ci.TipKarte == tipKarte &&
                (ticketCategory == null || ci.TicketCategory == ticketCategory) &&
                (dan == null || ci.Dan == dan) &&
                (datum == null || ci.Datum == datum)
            ).ToList();
            
            if (itemsToRemove.Any())
            {
                // NE ažuriraj broj kupljenih karata ovde - to se radi tek nakon stvarne kupovine
                // Karte u korpi nisu kupljene, samo su "rezervisane"
                
                // Ukloni stavke iz korpe
                user.Korpa.RemoveAll(ci => itemsToRemove.Contains(ci));
                await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            }
            
            return true;
        }
        
        //brise samo po kolicini, ako padne na 0 obrise ceo item
        public async Task<bool> DecreaseCartItemQuantityAsync(string userId, string eventId, string tipKarte, 
            int quantityToDecrease = 1, string? ticketCategory = null, int? dan = null, DateTime? datum = null)
        {
            if (quantityToDecrease <= 0)
                return false;
        
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null)
                return false;
        
            // Koristi iste kriterijume kao i za dodavanje
            var item = user.Korpa.FirstOrDefault(ci => 
                ci.EventId == eventId && 
                ci.TipKarte == tipKarte &&
                (ticketCategory == null || ci.TicketCategory == ticketCategory) &&
                (dan == null || ci.Dan == dan) &&
                (datum == null || ci.Datum == datum)
            );
            
            if (item == null)
                return false;
        
            if (quantityToDecrease > item.Kolicina)
                return false; // Ne dozvoljavamo da oduzme više nego što ima
        
            // NE ažuriraj broj kupljenih karata ovde - to se radi tek nakon stvarne kupovine
            // Karte u korpi nisu kupljene, samo su "rezervisane"
        
            if (quantityToDecrease == item.Kolicina)
            {
                user.Korpa.Remove(item); // Brišemo stavku jer količina pada na 0
            }
            else
            {
                item.Kolicina -= quantityToDecrease; // Smanjujemo količinu
            }
        
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            return true;
        }

        // Vraća listu CartItem objekata iz korpe
        public async Task<List<User.CartItem>> GetCartItemsAsync(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user?.Korpa ?? new List<User.CartItem>();
        }

        // Očisti korpu korisnika
        public async Task<bool> ClearCartAsync(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null)
                return false;

            user.Korpa.Clear();
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            return true;
        }
}