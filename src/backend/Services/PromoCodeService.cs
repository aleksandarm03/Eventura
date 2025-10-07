using MongoDB.Driver;
using Eventura.API.Models;
using Eventura.API.DTOs;
using System.Text.Json.Serialization;

namespace Eventura.API.Services
{
    public class PromoCodeService
    {
        private readonly IMongoCollection<Event> _eventsCollection;

        public PromoCodeService(IMongoDatabase database)
        {
            _eventsCollection = database.GetCollection<Event>("Events");
        }

        public async Task<PromoCodeValidationResponse> ValidatePromoCodeAsync(PromoCodeValidationRequest request)
        {
            
            try
            {
                // Dohvati event
                var eventData = await _eventsCollection.Find(e => e.Id == request.EventId).FirstOrDefaultAsync();
                
                if (eventData == null)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Događaj nije pronađen."
                    };
                }

                // Pronađi promo kod
                var promoCode = eventData.PromoKodovi?.FirstOrDefault(pk => 
                    pk.Naziv.Equals(request.PromoCode, StringComparison.OrdinalIgnoreCase));

                if (promoCode == null)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Promo kod nije pronađen."
                    };
                }

                // Proveri da li je aktivan
                if (!promoCode.Aktivnost)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Promo kod nije aktivan."
                    };
                }

                // Proveri datum trajanja
                if (promoCode.DatumDo < DateTime.UtcNow)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Promo kod je istekao."
                    };
                }

                // Proveri maksimalno korišćenje
                var remainingUsages = promoCode.MaxIskoriscenja - promoCode.BrIskoriscenih;
                if (remainingUsages <= 0)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Promo kod je iskorišćen maksimalan broj puta."
                    };
                }

                // Proveri da li se primenjuje na besplatne karte
                // Koristi tipKarte umesto ticketType jer ticketType je 'daily', 'bundle' ili 'legacy'
                var ticketType = eventData.TipoviUlaznica?.FirstOrDefault(t => t.Tip == request.TipKarte);
                if (ticketType == null)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Tip ulaznice nije pronađen."
                    };
                }

                // Računamo ukupnu cenu iz cart items umesto iz tipa ulaznice
                // jer cena može biti različita za različite dane ili tipove
                var ukupnaCena = request.CartItems.Sum(item => item.Cena * item.Kolicina);

                // Proveri da li se primenjuje na besplatne karte samo ako ima cart items
                if (request.CartItems.Count > 0 && ukupnaCena == 0)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = "Promo kod se ne može primeniti na besplatne karte."
                    };
                }

                // GLOBALNA VALIDACIJA: Proveri ukupan broj karata sa primenjenim promo kodom
                var totalTicketsWithPromoCode = 0;
                
                if (!string.IsNullOrEmpty(request.UserId))
                {
                    // Dohvati korpu korisnika
                    var userCollection = _eventsCollection.Database.GetCollection<User>("Users");
                    var user = await userCollection.Find(u => u.Id == request.UserId).FirstOrDefaultAsync();
                    
                    if (user != null)
                    {
                        // Prebroj sve karte u korpi za ovaj događaj
                        // Ovo je samo informativno - ne koristi se za validaciju
                        var totalTicketsInCart = user.Korpa
                            .Where(item => item.EventId == request.EventId)
                            .Sum(item => item.Kolicina);
                        
                        // TODO: Ovde treba da se proveri koliko karata već ima primenjen promo kod
                        // Za sada koristimo samo validaciju na osnovu trenutne primene
                        totalTicketsWithPromoCode = 0;
                    }
                }
                
                // Proveri da li korisnik pokušava da primeni na više karata nego što je dozvoljeno
                var totalTicketsInCartForTicketType = request.CartItems.Sum(item => item.Kolicina);
                
                // Proveri da li ukupan broj karata sa promo kodom prelazi limit
                if (totalTicketsWithPromoCode > remainingUsages)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = $"Promo kod je već primenjen na {totalTicketsWithPromoCode} karata. Maksimalno dozvoljeno: {remainingUsages}"
                    };
                }
                
                // Proveri da li nova primena prelazi limit samo ako ima cart items
                if (request.CartItems.Count > 0 && totalTicketsInCartForTicketType > remainingUsages)
                {
                    return new PromoCodeValidationResponse
                    {
                        IsValid = false,
                        Message = $"Nije moguće primeniti promo kod na ovoliko karata. Dostupnost: {remainingUsages}"
                    };
                }

                // Izračunaj originalnu cenu za ovaj tip ulaznice
                // Ako nema cart items (provera limita), koristi 0
                decimal originalTotal = request.CartItems.Count > 0 ? ukupnaCena : 0;

                // Izračunaj popust samo ako ima cart items
                decimal discountAmount = 0;
                decimal finalTotal = 0;
                
                if (request.CartItems.Count > 0)
                {
                    if (promoCode.TipPopusta.ToLower() == "percent")
                    {
                        // Procenat popusta (npr. 20% = 0.20)
                        discountAmount = originalTotal * (promoCode.Popust / 100m);
                    }
                    else if (promoCode.TipPopusta.ToLower() == "fixed")
                    {
                        // Fiksni popust
                        discountAmount = promoCode.Popust;
                    }

                    // Proveri da li je popust veći od cene
                    if (discountAmount > originalTotal)
                    {
                        discountAmount = originalTotal;
                    }

                    finalTotal = originalTotal - discountAmount;
                }

                var response = new PromoCodeValidationResponse
                {
                    IsValid = true,
                    Message = "Promo kod je uspešno primenjen.",
                    DiscountAmount = discountAmount,
                    OriginalTotal = originalTotal,
                    FinalTotal = finalTotal,
                    MaxUsages = promoCode.MaxIskoriscenja,
                    RemainingUsages = remainingUsages
                };
                return response;
            }
            catch (Exception ex)
            {
                return new PromoCodeValidationResponse
                {
                    IsValid = false,
                    Message = $"Greška pri validaciji promo koda: {ex.Message}"
                };
            }
        }

        public async Task<bool> IncrementPromoCodeUsageAsync(string eventId, string promoCodeName)
        {
            try
            {
                var filter = Builders<Event>.Filter.And(
                    Builders<Event>.Filter.Eq(e => e.Id, eventId),
                    Builders<Event>.Filter.ElemMatch(e => e.PromoKodovi, 
                        pk => pk.Naziv.Equals(promoCodeName, StringComparison.OrdinalIgnoreCase))
                );

                var update = Builders<Event>.Update.Inc("PromoKodovi.$.BrIskoriscenih", 1);

                var result = await _eventsCollection.UpdateOneAsync(filter, update);
                return result.ModifiedCount > 0;
            }
            catch (Exception)
            {
                return false;
            }
        }
    }
}
