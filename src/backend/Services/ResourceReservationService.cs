using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Driver;

namespace Eventura.API.Services
{
    public class ResourceReservationService
    {
        private readonly IMongoCollection<ResourceReservation> _reservationsCollection;
        private readonly IMongoCollection<Event> _eventsCollection;
        private readonly IMongoCollection<User> _usersCollection;

        public ResourceReservationService(IMongoDatabase database)
        {
            _reservationsCollection = database.GetCollection<ResourceReservation>("ResourceReservations");
            _eventsCollection = database.GetCollection<Event>("Events");
            _usersCollection = database.GetCollection<User>("Users");
        }

        // Kreiraj rezervaciju resursa
        public async Task<ResourceReservationResponse> CreateReservationAsync(string userId, CreateResourceReservationRequest request)
        {
            try
            {
                // Proveri da li event postoji
                var eventDoc = await _eventsCollection.Find(e => e.Id == request.EventId).FirstOrDefaultAsync();
                if (eventDoc == null)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = "Događaj nije pronađen"
                    };
                }

                // Proveri da li dan postoji
                if (request.DayIndex < 0 || request.DayIndex >= eventDoc.Dani.Count)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = "Nevažeći indeks dana"
                    };
                }

                var day = eventDoc.Dani[request.DayIndex];
                
                // Pronađi resurs u eventu
                var resource = eventDoc.Resursi?.FirstOrDefault(r => r.Id == request.ResourceId);
                if (resource == null)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = "Resurs nije pronađen u događaju"
                    };
                }

                // Proveri da li je resurs dostupan za rezervaciju
                if (resource.Rezervacija == null || !resource.Rezervacija.ZaRezervaciju)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = "Ovaj resurs nije dostupan za rezervaciju"
                    };
                }

                // Proveri dostupnost količine
                var availableQuantity = resource.Rezervacija.Kolicina - resource.Rezervacija.Rezervisano;
                if (request.Quantity > availableQuantity)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = $"Nedovoljno dostupnih resursa. Dostupno: {availableQuantity}, Traženo: {request.Quantity}"
                    };
                }

                // Proveri da li korisnik već ima rezervaciju za ovaj resurs i dan
                var existingReservation = await _reservationsCollection.Find(r => 
                    r.UserId == userId && 
                    r.EventId == request.EventId && 
                    r.ResourceId == request.ResourceId && 
                    r.DayIndex == request.DayIndex &&
                    r.Status != "CANCELLED"
                ).FirstOrDefaultAsync();

                if (existingReservation != null)
                {
                    return new ResourceReservationResponse
                    {
                        Success = false,
                        Message = "Već imate rezervaciju za ovaj resurs na ovaj dan"
                    };
                }

                // Dohvati informacije o dobavljaču
                var supplier = await _usersCollection.Find(u => u.Id == resource.VlasnikId).FirstOrDefaultAsync();

                // Kreiraj rezervaciju
                var reservation = new ResourceReservation
                {
                    UserId = userId,
                    EventId = request.EventId,
                    ResourceId = request.ResourceId,
                    ResourceName = resource.Naziv,
                    ResourceType = resource.Tip,
                    ResourceCategory = resource.Kategorija,
                    ResourceDescription = resource.Opis,
                    ResourceImage = resource.Slika,
                    ReservationDate = DateTime.UtcNow,
                    EventDate = day.Datum,
                    DayIndex = request.DayIndex,
                    DayName = day.Naziv,
                    Quantity = request.Quantity,
                    PricePerUnit = resource.Rezervacija?.Cena ?? 0,
                    TotalPrice = (resource.Rezervacija?.Cena ?? 0) * request.Quantity,
                    Status = "PENDING",
                    SupplierId = resource.VlasnikId,
                    SupplierName = supplier != null ? $"{supplier.Ime} {supplier.Prezime}" : "Nepoznato"
                };

                await _reservationsCollection.InsertOneAsync(reservation);

                // Ažuriraj broj rezervisanih resursa u eventu
                if (resource.Rezervacija != null)
                {
                    resource.Rezervacija.Rezervisano += request.Quantity;
                    await _eventsCollection.ReplaceOneAsync(e => e.Id == request.EventId, eventDoc);
                }

                return new ResourceReservationResponse
                {
                    Success = true,
                    Message = "Rezervacija uspešno kreirana",
                    Reservation = new ResourceReservationDto
                    {
                        Id = reservation.Id,
                        UserId = reservation.UserId,
                        EventId = reservation.EventId,
                        ResourceId = reservation.ResourceId,
                        ResourceName = reservation.ResourceName,
                        ResourceType = reservation.ResourceType,
                        ResourceCategory = reservation.ResourceCategory,
                        ResourceDescription = reservation.ResourceDescription,
                        ResourceImage = reservation.ResourceImage,
                        ReservationDate = reservation.ReservationDate,
                        EventDate = reservation.EventDate,
                        DayIndex = reservation.DayIndex,
                        DayName = reservation.DayName,
                        Quantity = reservation.Quantity,
                        PricePerUnit = reservation.PricePerUnit,
                        TotalPrice = reservation.TotalPrice,
                        Status = reservation.Status,
                        CreatedAt = reservation.CreatedAt,
                        UpdatedAt = reservation.UpdatedAt,
                        SupplierId = reservation.SupplierId,
                        SupplierName = reservation.SupplierName
                    },
                    TotalPrice = reservation.TotalPrice
                };
            }
            catch (Exception ex)
            {
                return new ResourceReservationResponse
                {
                    Success = false,
                    Message = $"Greška pri kreiranju rezervacije: {ex.Message}"
                };
            }
        }

        // Dohvati sve rezervacije za korisnika
        public async Task<List<ResourceReservationDto>> GetUserReservationsAsync(string userId)
        {
            var reservations = await _reservationsCollection.Find(r => r.UserId == userId)
                .SortByDescending(r => r.CreatedAt)
                .ToListAsync();

            return reservations.Select(r => new ResourceReservationDto
            {
                Id = r.Id,
                UserId = r.UserId,
                EventId = r.EventId,
                ResourceId = r.ResourceId,
                ResourceName = r.ResourceName,
                ResourceType = r.ResourceType,
                ResourceCategory = r.ResourceCategory,
                ResourceDescription = r.ResourceDescription,
                ResourceImage = r.ResourceImage,
                ReservationDate = r.ReservationDate,
                EventDate = r.EventDate,
                DayIndex = r.DayIndex,
                DayName = r.DayName,
                Quantity = r.Quantity,
                PricePerUnit = r.PricePerUnit,
                TotalPrice = r.TotalPrice,
                Status = r.Status,
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt,
                SupplierId = r.SupplierId,
                SupplierName = r.SupplierName
            }).ToList();
        }

        // Dohvati rezervacije za određeni event
        public async Task<List<ResourceReservationDto>> GetEventReservationsAsync(string eventId)
        {
            var reservations = await _reservationsCollection.Find(r => r.EventId == eventId)
                .SortByDescending(r => r.CreatedAt)
                .ToListAsync();

            return reservations.Select(r => new ResourceReservationDto
            {
                Id = r.Id,
                UserId = r.UserId,
                EventId = r.EventId,
                ResourceId = r.ResourceId,
                ResourceName = r.ResourceName,
                ResourceType = r.ResourceType,
                ResourceCategory = r.ResourceCategory,
                ResourceDescription = r.ResourceDescription,
                ResourceImage = r.ResourceImage,
                ReservationDate = r.ReservationDate,
                EventDate = r.EventDate,
                DayIndex = r.DayIndex,
                DayName = r.DayName,
                Quantity = r.Quantity,
                PricePerUnit = r.PricePerUnit,
                TotalPrice = r.TotalPrice,
                Status = r.Status,
                CreatedAt = r.CreatedAt,
                UpdatedAt = r.UpdatedAt,
                SupplierId = r.SupplierId,
                SupplierName = r.SupplierName
            }).ToList();
        }

        // Ažuriraj rezervaciju
        public async Task<ResourceReservationResponse> UpdateReservationAsync(string reservationId, UpdateResourceReservationRequest request)
        {
            var reservation = await _reservationsCollection.Find(r => r.Id == reservationId).FirstOrDefaultAsync();
            if (reservation == null)
            {
                return new ResourceReservationResponse
                {
                    Success = false,
                    Message = "Rezervacija nije pronađena"
                };
            }

            // Ako se menja količina, proveri dostupnost
            if (request.Quantity != reservation.Quantity)
            {
                var eventDoc = await _eventsCollection.Find(e => e.Id == reservation.EventId).FirstOrDefaultAsync();
                var resource = eventDoc?.Resursi?.FirstOrDefault(r => r.Id == reservation.ResourceId);
                
                if (resource != null && resource.Rezervacija != null)
                {
                    var availableQuantity = resource.Rezervacija.Kolicina - resource.Rezervacija.Rezervisano + reservation.Quantity;
                    if (request.Quantity > availableQuantity)
                    {
                        return new ResourceReservationResponse
                        {
                            Success = false,
                            Message = $"Nedovoljno dostupnih resursa. Dostupno: {availableQuantity}, Traženo: {request.Quantity}"
                        };
                    }

                    // Ažuriraj broj rezervisanih resursa
                    resource.Rezervacija.Rezervisano = resource.Rezervacija.Rezervisano - reservation.Quantity + request.Quantity;
                    await _eventsCollection.ReplaceOneAsync(e => e.Id == reservation.EventId, eventDoc);
                }
            }

            // Ažuriraj rezervaciju
            var update = Builders<ResourceReservation>.Update
                .Set(r => r.Quantity, request.Quantity)
                .Set(r => r.Status, request.Status)
                .Set(r => r.TotalPrice, reservation.PricePerUnit * request.Quantity)
                .Set(r => r.UpdatedAt, DateTime.UtcNow);

            await _reservationsCollection.UpdateOneAsync(r => r.Id == reservationId, update);

            // Dohvati ažuriranu rezervaciju
            var updatedReservation = await _reservationsCollection.Find(r => r.Id == reservationId).FirstOrDefaultAsync();

            return new ResourceReservationResponse
            {
                Success = true,
                Message = "Rezervacija uspešno ažurirana",
                Reservation = new ResourceReservationDto
                {
                    Id = updatedReservation.Id,
                    UserId = updatedReservation.UserId,
                    EventId = updatedReservation.EventId,
                    ResourceId = updatedReservation.ResourceId,
                    ResourceName = updatedReservation.ResourceName,
                    ResourceType = updatedReservation.ResourceType,
                    ResourceCategory = updatedReservation.ResourceCategory,
                    ResourceDescription = updatedReservation.ResourceDescription,
                    ResourceImage = updatedReservation.ResourceImage,
                    ReservationDate = updatedReservation.ReservationDate,
                    EventDate = updatedReservation.EventDate,
                    DayIndex = updatedReservation.DayIndex,
                    DayName = updatedReservation.DayName,
                    Quantity = updatedReservation.Quantity,
                    PricePerUnit = updatedReservation.PricePerUnit,
                    TotalPrice = updatedReservation.TotalPrice,
                    Status = updatedReservation.Status,
                    CreatedAt = updatedReservation.CreatedAt,
                    UpdatedAt = updatedReservation.UpdatedAt,
                    SupplierId = updatedReservation.SupplierId,
                    SupplierName = updatedReservation.SupplierName
                },
                TotalPrice = updatedReservation.TotalPrice
            };
        }

        // Otkaži rezervaciju
        public async Task<ResourceReservationResponse> CancelReservationAsync(string reservationId)
        {
            var reservation = await _reservationsCollection.Find(r => r.Id == reservationId).FirstOrDefaultAsync();
            if (reservation == null)
            {
                return new ResourceReservationResponse
                {
                    Success = false,
                    Message = "Rezervacija nije pronađena"
                };
            }

            // Vrati rezervisane resurse u event pre brisanja rezervacije
            var eventDoc = await _eventsCollection.Find(e => e.Id == reservation.EventId).FirstOrDefaultAsync();
            if (eventDoc != null)
            {
                var resource = eventDoc.Resursi?.FirstOrDefault(r => r.Id == reservation.ResourceId);
                if (resource != null && resource.Rezervacija != null)
                {
                    resource.Rezervacija.Rezervisano = Math.Max(0, resource.Rezervacija.Rezervisano - reservation.Quantity);
                    await _eventsCollection.ReplaceOneAsync(e => e.Id == reservation.EventId, eventDoc);
                }
            }

            // Obriši rezervaciju iz baze
            var deleteResult = await _reservationsCollection.DeleteOneAsync(r => r.Id == reservationId);
            
            if (deleteResult.DeletedCount > 0)
            {
                return new ResourceReservationResponse
                {
                    Success = true,
                    Message = "Rezervacija uspešno otkazana"
                };
            }
            else
            {
                return new ResourceReservationResponse
                {
                    Success = false,
                    Message = "Greška pri otkazivanju rezervacije"
                };
            }
        }

        // Dohvati dostupne resurse za event i dan
        public async Task<List<ResourceDto>> GetAvailableResourcesForEventAndDayAsync(string eventId, int dayIndex)
        {
            var eventDoc = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (eventDoc == null || dayIndex < 0 || dayIndex >= eventDoc.Dani.Count)
            {
                return new List<ResourceDto>();
            }

            var day = eventDoc.Dani[dayIndex];
            
            // Filtriraj resurse koji su dostupni za rezervaciju i prijavljeni za ovaj dan (bez Dostupnost provere)
            var availableResources = eventDoc.Resursi?.Where(r => 
                r.Rezervacija != null &&
                r.Rezervacija.ZaRezervaciju &&
                day.PrijavljeniResursi?.Any(pr => pr.ResourceId == r.Id) == true
            ).ToList() ?? new List<Resource>();

            return availableResources.Select(r => new ResourceDto
            {
                Id = r.Id,
                Naziv = r.Naziv,
                Opis = r.Opis,
                Tip = r.Tip,
                VlasnikId = r.VlasnikId,
                Slika = r.Slika,
                Kategorija = r.Kategorija,
                DatumOd = r.DatumOd,
                DatumDo = r.DatumDo,
                Dostupnost = r.Dostupnost,
                Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                {
                    ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                    Cena = r.Rezervacija.Cena,
                    Kolicina = r.Rezervacija.Kolicina,
                    Rezervisano = r.Rezervacija.Rezervisano
                } : new ResourceDto.RezervacijaInfo()
            }).ToList();
        }

        // Dohvati sve dostupne resurse za event (bez filtriranja po danu)
        public async Task<List<ResourceDto>> GetAvailableResourcesForEventAsync(string eventId)
        {
            var eventDoc = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (eventDoc == null)
            {
                Console.WriteLine($"Event {eventId} not found");
                return new List<ResourceDto>();
            }
            
            Console.WriteLine($"Event {eventId} found. Total resources: {eventDoc.Resursi?.Count ?? 0}");
            
            // Filtriraj resurse koji su dostupni za rezervaciju (bez Dostupnost provere)
            var availableResources = eventDoc.Resursi?.Where(r => 
                r.Rezervacija != null &&
                r.Rezervacija.ZaRezervaciju
            ).ToList() ?? new List<Resource>();

            Console.WriteLine($"Available resources after filtering: {availableResources.Count}");
            
            // Debug: Log all resources before filtering
            if (eventDoc.Resursi != null)
            {
                Console.WriteLine("All resources in event:");
                foreach (var r in eventDoc.Resursi)
                {
                    Console.WriteLine($"  - {r.Naziv}: Rezervacija={r.Rezervacija != null}, ZaRezervaciju={r.Rezervacija?.ZaRezervaciju}, Dostupnost={r.Dostupnost}");
                }
            }

            var result = availableResources.Select(r => new ResourceDto
            {
                Id = r.Id,
                Naziv = r.Naziv,
                Opis = r.Opis,
                Tip = r.Tip,
                VlasnikId = r.VlasnikId,
                Slika = r.Slika,
                Kategorija = r.Kategorija,
                DatumOd = r.DatumOd,
                DatumDo = r.DatumDo,
                Dostupnost = r.Dostupnost,
                Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                {
                    ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                    Cena = r.Rezervacija.Cena,
                    Kolicina = r.Rezervacija.Kolicina,
                    Rezervisano = r.Rezervacija.Rezervisano
                } : new ResourceDto.RezervacijaInfo()
            }).ToList();

            // Debug logging
            Console.WriteLine($"Returning {result.Count} resources:");
            foreach (var resource in result)
            {
                Console.WriteLine($"Resource: {resource.Naziv}, Tip: {resource.Tip}, Cena: {resource.Rezervacija.Cena}, Kolicina: {resource.Rezervacija.Kolicina}");
            }

            return result;
        }

        // Dohvati event po ID-ju
        public async Task<Event?> GetEventAsync(string eventId)
        {
            return await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
        }
    }
}
