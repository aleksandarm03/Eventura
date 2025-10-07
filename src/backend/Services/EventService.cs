using MongoDB.Driver;
using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Bson;
using System.Text.RegularExpressions;
using System.Text.Json;

namespace Eventura.API.Services
{
    public class EventService
    {
        private readonly IMongoCollection<Event> _eventsCollection;
        private readonly ITimeService _timeService;
        private readonly UserService _userService;

        public EventService(IMongoDatabase database, ITimeService timeService, UserService userService)
        {
            _eventsCollection = database.GetCollection<Event>("Events");
            _timeService = timeService;
            _userService = userService;
        }

        public async Task<List<EventDto>> GetAllAsync()
        {
            var events = await _eventsCollection.Find(_ => true).ToListAsync();
            return events.Select(e => new EventDto
            {
                Id = e.Id,
                Naziv = e.Naziv,
                Opis = e.Opis,
                Kategorija = e.Kategorija,
                Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                {
                    Base64 = s.Base64,
                    Banner = s.Banner
                }).ToList() ?? new List<EventDto.EventImageDto>(),
                DatumOd = _timeService.ToLocal(e.DatumOd),
                DatumDo = _timeService.ToLocal(e.DatumDo),
                VremePocetka = e.VremePocetka,
                Kapacitet = e.Kapacitet,
                TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                {
                    Tip = t.Tip,
                    BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                    {
                        Cena = t.BundleKarta.Cena,
                        Kolicina = t.BundleKarta.Kolicina,
                        BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                    } : null,
                    DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                    {
                        Dan = dk.Dan,
                        Datum = _timeService.ToLocal(dk.Datum),
                        Cena = dk.Cena,
                        Kolicina = dk.Kolicina,
                        BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                    }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                Dani = e.Dani?.Select(d => new EventDto.DanInfo
                {
                    Datum = _timeService.ToLocal(d.Datum),
                    VremePocetka = d.VremePocetka,
                    VremeZavrsetka = d.VremeZavrsetka,
                    Opis = d.Opis,
                    Naziv = d.Naziv ?? string.Empty,
                    PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                    PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                    {
                        ResourceId = r.ResourceId,
                        SupplierId = r.SupplierId
                    }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                }).ToList() ?? new List<EventDto.DanInfo>(),
                KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                    Naziv = pk.Naziv,
                    Aktivnost = pk.Aktivnost,
                    DatumDo = pk.DatumDo,
                    Popust = pk.Popust,
                    TipPopusta = pk.TipPopusta,
                    MaxIskoriscenja = pk.MaxIskoriscenja,
                    BrIskoriscenih = pk.BrIskoriscenih
                }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                Resursi = e.Resursi?.Select(r => new ResourceDto {
                    Id = r.Id,
                    Naziv = r.Naziv,
                    DatumOd = r.DatumOd,
                    DatumDo = r.DatumDo,
                    Dostupnost = r.Dostupnost,
                    Opis = r.Opis,
                    Tip = r.Tip,
                    VlasnikId = r.VlasnikId,
                    Slika = r.Slika,
                    Kategorija = r.Kategorija,
                    Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                    {
                        ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                        Cena = r.Rezervacija.Cena,
                        Kolicina = r.Rezervacija.Kolicina,
                        Rezervisano = r.Rezervacija.Rezervisano
                    } : new ResourceDto.RezervacijaInfo()
                }).ToList() ?? new List<ResourceDto>(),
                Blog = e.Blog ?? string.Empty,
                SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                Objavljeno = e.Objavljeno,
                Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                    Grad = l.Grad,
                    Mapa = l.Mapa,
                    Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                        Lat = m.Lat,
                        Lon = m.Lon,
                        Naziv = m.Naziv,
                        Boja = m.Boja,
                        Velicina = m.Velicina,
                        Oblik = m.Oblik,
                        CustomIcon = m.CustomIcon,
                        IconType = m.IconType
                    }).ToList() ?? new List<EventDto.MarkerInfo>(),
                    Granice = l.Granice ?? new List<object>()
                }).ToList() ?? new List<EventDto.LokacijaInfo>()
            }).ToList();
        }

        public async Task<EventDto?> GetByIdAsync(string id)
        {
            var e = await _eventsCollection.Find(ev => ev.Id == id).FirstOrDefaultAsync();
            if (e == null) return null;

            return new EventDto
            {
                Id = e.Id,
                Naziv = e.Naziv,
                Opis = e.Opis,
                Kategorija = e.Kategorija,
                Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                {
                    Base64 = s.Base64,
                    Banner = s.Banner
                }).ToList() ?? new List<EventDto.EventImageDto>(),
                DatumOd = _timeService.ToLocal(e.DatumOd),
                DatumDo = _timeService.ToLocal(e.DatumDo),
                VremePocetka = e.VremePocetka,
                Kapacitet = e.Kapacitet,
                TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                {
                    Tip = t.Tip,
                    BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                    {
                        Cena = t.BundleKarta.Cena,
                        Kolicina = t.BundleKarta.Kolicina,
                        BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                    } : null,
                    DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                    {
                        Dan = dk.Dan,
                        Datum = _timeService.ToLocal(dk.Datum),
                        Cena = dk.Cena,
                        Kolicina = dk.Kolicina,
                        BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                    }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                Dani = e.Dani?.Select(d => new EventDto.DanInfo
                {
                    Datum = _timeService.ToLocal(d.Datum),
                    VremePocetka = d.VremePocetka,
                    VremeZavrsetka = d.VremeZavrsetka,
                    Opis = d.Opis,
                    Naziv = d.Naziv ?? string.Empty,
                    PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                    PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                    {
                        ResourceId = r.ResourceId,
                        SupplierId = r.SupplierId
                    }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                }).ToList() ?? new List<EventDto.DanInfo>(),
                KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                    Naziv = pk.Naziv,
                    Aktivnost = pk.Aktivnost,
                    DatumDo = pk.DatumDo,
                    Popust = pk.Popust,
                    TipPopusta = pk.TipPopusta,
                    MaxIskoriscenja = pk.MaxIskoriscenja,
                    BrIskoriscenih = pk.BrIskoriscenih
                }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                Resursi = e.Resursi?.Select(r => new ResourceDto {
                    Id = r.Id,
                    Naziv = r.Naziv,
                    DatumOd = r.DatumOd,
                    DatumDo = r.DatumDo,
                    Dostupnost = r.Dostupnost,
                    Opis = r.Opis,
                    Tip = r.Tip,
                    VlasnikId = r.VlasnikId,
                    Slika = r.Slika,
                    Kategorija = r.Kategorija,
                    Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                    {
                        ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                        Cena = r.Rezervacija.Cena,
                        Kolicina = r.Rezervacija.Kolicina,
                        Rezervisano = r.Rezervacija.Rezervisano
                    } : new ResourceDto.RezervacijaInfo()
                }).ToList() ?? new List<ResourceDto>(),
                Blog = e.Blog ?? string.Empty,
                SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                Objavljeno = e.Objavljeno,
                Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                    Grad = l.Grad,
                    Mapa = l.Mapa,
                    Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                        Lat = m.Lat,
                        Lon = m.Lon,
                        Naziv = m.Naziv,
                        Boja = m.Boja,
                        Velicina = m.Velicina,
                        Oblik = m.Oblik,
                        CustomIcon = m.CustomIcon,
                        IconType = m.IconType
                    }).ToList() ?? new List<EventDto.MarkerInfo>(),
                    Granice = l.Granice ?? new List<object>()
                }).ToList() ?? new List<EventDto.LokacijaInfo>()
            };
        }

        public async Task CreateAsync(EventDto newEvent, string organizatorId)
        {
            var ev = new Event
            {
                // Id će MongoDB automatski generisati
                Naziv = newEvent.Naziv,
                Opis = newEvent.Opis,
                Kategorija = newEvent.Kategorija,
                OrganizatorId = organizatorId,
                Slike = newEvent.Slike?.Select(s => new Event.EventImage
                {
                    Base64 = s.Base64,
                    Banner = s.Banner
                }).ToList() ?? new List<Event.EventImage>(),
                DatumOd = _timeService.ToUtc(newEvent.DatumOd.ToString("yyyy-MM-dd")),
                DatumDo = _timeService.ToUtc(newEvent.DatumDo.ToString("yyyy-MM-dd")),
                VremePocetka = newEvent.VremePocetka,
                Kapacitet = newEvent.Kapacitet,
                TipoviUlaznica = newEvent.TipoviUlaznica?.Select(t => new Event.TipUlaznice
                {
                    Tip = t.Tip,
                    BundleKarta = t.BundleKarta != null ? new Event.BundleKarta
                    {
                        Cena = t.BundleKarta.Cena,
                        Kolicina = t.BundleKarta.Kolicina,
                        BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                    } : null,
                    DnevneKarte = t.DnevneKarte?.Select(dk => new Event.DnevnaKarta
                    {
                        Dan = dk.Dan,
                        Datum = _timeService.ToUtc(dk.Datum.ToString("yyyy-MM-dd")),
                        Cena = dk.Cena,
                        Kolicina = dk.Kolicina,
                        BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                    }).ToList() ?? new List<Event.DnevnaKarta>()
                }).ToList() ?? new List<Event.TipUlaznice>(),
                DobavljaciKategorije = newEvent.DobavljaciKategorije ?? new List<string>(),
                Dani = newEvent.Dani?.Select(d => new Event.DanInfo
                {
                    Datum = _timeService.ToUtc(d.Datum.ToString("yyyy-MM-dd")),
                    VremePocetka = d.VremePocetka,
                    VremeZavrsetka = d.VremeZavrsetka,
                    Opis = d.Opis,
                    Naziv = d.Naziv ?? string.Empty,
                    PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                    PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new Event.ResourceRegistration
                    {
                        ResourceId = r.ResourceId,
                        SupplierId = r.SupplierId
                    }).ToList() ?? new List<Event.ResourceRegistration>()
                }).ToList() ?? new List<Event.DanInfo>(),
                KupljeneKarte = newEvent.KupljeneKarte ?? new List<string>(),
                PromoKodovi = newEvent.PromoKodovi?.Select(pk => new Event.PromoKodInfo {
                    Naziv = pk.Naziv,
                    Aktivnost = pk.Aktivnost,
                    DatumDo = pk.DatumDo,
                    Popust = pk.Popust,
                    TipPopusta = pk.TipPopusta,
                    MaxIskoriscenja = pk.MaxIskoriscenja,
                    BrIskoriscenih = pk.BrIskoriscenih
                }).ToList() ?? new List<Event.PromoKodInfo>(),
                Resursi = newEvent.Resursi?.Select(r => new Resource {
                    Id = r.Id,
                    Naziv = r.Naziv,
                    DatumOd = r.DatumOd,
                    DatumDo = r.DatumDo,
                    Dostupnost = r.Dostupnost,
                    Opis = r.Opis,
                    Tip = r.Tip,
                    VlasnikId = r.VlasnikId,
                    Slika = r.Slika,
                    Kategorija = r.Kategorija,
                    Rezervacija = r.Rezervacija != null ? new Resource.RezervacijaInfo
                    {
                        ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                        Cena = r.Rezervacija.Cena,
                        Kolicina = r.Rezervacija.Kolicina,
                        Rezervisano = r.Rezervacija.Rezervisano
                    } : new Resource.RezervacijaInfo()
                }).ToList() ?? new List<Resource>(),
                Blog = newEvent.Blog ?? string.Empty,
                SmestajPonuda = newEvent.SmestajPonuda ?? string.Empty,
                Objavljeno = false,
                Lokacije = newEvent.Lokacije?.Select(l => new Event.LokacijaInfo {
                    Grad = l.Grad,
                    Mapa = l.Mapa,
                    Markeri = l.Markeri?.Select(m => new Event.MarkerInfo {
                        Lat = m.Lat,
                        Lon = m.Lon,
                        Naziv = m.Naziv,
                        Boja = m.Boja,
                        Velicina = m.Velicina,
                        Oblik = m.Oblik,
                        CustomIcon = m.CustomIcon,
                        IconType = m.IconType
                    }).ToList() ?? new List<Event.MarkerInfo>()
                }).ToList() ?? new List<Event.LokacijaInfo>()
            };

            await _eventsCollection.InsertOneAsync(ev);

            // Dodaj ID eventa u KreiraniEventovi kod korisnika
            var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
            var filter = Builders<User>.Filter.Eq(u => u.Id, organizatorId);
            var update = Builders<User>.Update.AddToSet(u => u.KreiraniEventovi, ev.Id);
            await usersCollection.UpdateOneAsync(filter, update);
        }

        public async Task<bool> UpdateAsync(string id, EventDto updatedEvent)
        {

            
            try
            {
                var ev = new Event
                {
                    Id = id,
                    Naziv = updatedEvent.Naziv,
                    Opis = updatedEvent.Opis,
                    Kategorija = updatedEvent.Kategorija,
                    Slike = updatedEvent.Slike?.Select(s => new Event.EventImage
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<Event.EventImage>(),
                    DatumOd = _timeService.ToUtc(updatedEvent.DatumOd.ToString("yyyy-MM-dd")),
                    DatumDo = _timeService.ToUtc(updatedEvent.DatumDo.ToString("yyyy-MM-dd")),
                    VremePocetka = updatedEvent.VremePocetka,
                    Kapacitet = updatedEvent.Kapacitet,
                    TipoviUlaznica = updatedEvent.TipoviUlaznica?.Select(t => new Event.TipUlaznice
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new Event.BundleKarta
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new Event.DnevnaKarta
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToUtc(dk.Datum.ToString("yyyy-MM-dd")),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<Event.DnevnaKarta>()
                    }).ToList() ?? new List<Event.TipUlaznice>(),
                    DobavljaciKategorije = updatedEvent.DobavljaciKategorije ?? new List<string>(),
                    Dani = updatedEvent.Dani?.Select(d => new Event.DanInfo
                    {
                        Datum = _timeService.ToUtc(d.Datum.ToString("yyyy-MM-dd")),
                        VremePocetka = d.VremePocetka,
                        VremeZavrsetka = d.VremeZavrsetka,
                        Opis = d.Opis,
                        Naziv = d.Naziv ?? string.Empty,
                        PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                        PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new Event.ResourceRegistration
                        {
                            ResourceId = r.ResourceId,
                            SupplierId = r.SupplierId
                        }).ToList() ?? new List<Event.ResourceRegistration>()
                    }).ToList() ?? new List<Event.DanInfo>(),
                    KupljeneKarte = updatedEvent.KupljeneKarte,
                    PromoKodovi = updatedEvent.PromoKodovi?.Select(pk => new Event.PromoKodInfo {
                        Naziv = pk.Naziv,
                        Aktivnost = pk.Aktivnost,
                        DatumDo = pk.DatumDo,
                        Popust = pk.Popust,
                        TipPopusta = pk.TipPopusta,
                        MaxIskoriscenja = pk.MaxIskoriscenja,
                        BrIskoriscenih = pk.BrIskoriscenih
                    }).ToList() ?? new List<Event.PromoKodInfo>(),
                    Resursi = updatedEvent.Resursi?.Select(r => new Resource {
                        Id = r.Id,
                        Naziv = r.Naziv,
                        DatumOd = r.DatumOd,
                        DatumDo = r.DatumDo,
                        Dostupnost = r.Dostupnost,
                        Opis = r.Opis,
                        Tip = r.Tip,
                        VlasnikId = r.VlasnikId,
                        Slika = r.Slika,
                        Kategorija = r.Kategorija,
                        Rezervacija = r.Rezervacija != null ? new Resource.RezervacijaInfo
                        {
                            ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                            Cena = r.Rezervacija.Cena,
                            Kolicina = r.Rezervacija.Kolicina,
                            Rezervisano = r.Rezervacija.Rezervisano
                        } : new Resource.RezervacijaInfo()
                    }).ToList() ?? new List<Resource>(),
                    Blog = updatedEvent.Blog ?? string.Empty,
                    SmestajPonuda = updatedEvent.SmestajPonuda ?? string.Empty,
                    Objavljeno = updatedEvent.Objavljeno,
                    Lokacije = updatedEvent.Lokacije?.Select(l => new Event.LokacijaInfo {
                        Grad = l.Grad,
                        Mapa = l.Mapa,
                        Markeri = l.Markeri?.Select(m => new Event.MarkerInfo {
                            Lat = m.Lat,
                            Lon = m.Lon,
                            Naziv = m.Naziv,
                            Boja = m.Boja,
                            Velicina = m.Velicina,
                            Oblik = m.Oblik
                        }).ToList() ?? new List<Event.MarkerInfo>(),
                        Granice = l.Granice ?? new List<object>()
                    }).ToList() ?? new List<Event.LokacijaInfo>()
                };

                

                var result = await _eventsCollection.ReplaceOneAsync(e => e.Id == id, ev);
                
                return result.MatchedCount > 0;
            }
            catch (Exception ex)
            {
                
                return false;
            }
        }

        public async Task<bool> PartialUpdateAsync(string id, Dictionary<string, object> updates)
        {
            try
            {
                // Proveri da li se datumi menjaju
                bool datesChanged = updates.ContainsKey("datumOd") || updates.ContainsKey("datumDo");
                
                var updateDefinition = Builders<Event>.Update;
                var updateOperations = new List<UpdateDefinition<Event>>();

                foreach (var update in updates)
                {
                    switch (update.Key.ToLower())
                    {
                        case "naziv":
                            updateOperations.Add(updateDefinition.Set("Naziv", update.Value.ToString()));
                            break;
                        case "opis":
                            updateOperations.Add(updateDefinition.Set("Opis", update.Value.ToString()));
                            break;
                        case "kategorija":
                            updateOperations.Add(updateDefinition.Set("Kategorija", update.Value.ToString()));
                            break;
                        case "datumod":
                            if (DateTime.TryParse(update.Value.ToString(), out var datumOd))
                            {
                                updateOperations.Add(updateDefinition.Set("DatumOd", _timeService.ToUtc(update.Value.ToString())));
                                // Ako se datumOd menja, treba da se očiste resursi koji više nisu relevantni
                                await CleanupSuppliersAfterDateChange(id, "datumOd", update.Value.ToString());
                                
                                // Ažuriraj dani niz sa novim datumima, ali bez prijavljenih podataka
                                if (updates.ContainsKey("dani"))
                                {
                                    var daniUpdate = updates["dani"];
                                    if (daniUpdate is JsonElement daniElement && daniElement.ValueKind == JsonValueKind.Array)
                                    {
                                        var convertedDani = daniElement.EnumerateArray().Select(d => new Event.DanInfo
                                        {
                                            Datum = _timeService.ToUtc(d.TryGetProperty("datum", out var datumProp) ? 
                                                datumProp.GetString() ?? DateTime.MinValue.ToString("yyyy-MM-dd") : DateTime.MinValue.ToString("yyyy-MM-dd")),
                                            VremePocetka = d.TryGetProperty("vremePocetka", out var vremePocetkaProp) ? vremePocetkaProp.GetString() ?? "" : "",
                                            VremeZavrsetka = d.TryGetProperty("vremeZavrsetka", out var vremeZavrsetkaProp) ? vremeZavrsetkaProp.GetString() ?? "" : "",
                                            Opis = d.TryGetProperty("opis", out var opisProp) ? opisProp.GetString() ?? "" : "",
                                            Naziv = d.TryGetProperty("naziv", out var nazivProp) ? nazivProp.GetString() ?? "" : "",
                                            // Prazni nizovi za prijavljene podatke
                                            PrijavljeniDobavljaci = new List<string>(),
                                            PrijavljeniResursi = new List<Event.ResourceRegistration>()
                                        }).ToList();
                                        updateOperations.Add(updateDefinition.Set("Dani", convertedDani));
                                    }
                                }
                            }
                            break;
                        case "datumdo":
                            if (DateTime.TryParse(update.Value.ToString(), out var datumDo))
                            {
                                updateOperations.Add(updateDefinition.Set("DatumDo", _timeService.ToUtc(update.Value.ToString())));
                                // Ako se datumDo menja, treba da se očiste resursi koji više nisu relevantni
                                await CleanupSuppliersAfterDateChange(id, "datumDo", update.Value.ToString());
                                
                                // Ažuriraj dani niz sa novim datumima, ali bez prijavljenih podataka
                                if (updates.ContainsKey("dani"))
                                {
                                    var daniUpdate = updates["dani"];
                                    if (daniUpdate is JsonElement daniElement && daniElement.ValueKind == JsonValueKind.Array)
                                    {
                                        var convertedDani = daniElement.EnumerateArray().Select(d => new Event.DanInfo
                                        {
                                            Datum = _timeService.ToUtc(d.TryGetProperty("datum", out var datumProp) ? 
                                                datumProp.GetString() ?? DateTime.MinValue.ToString("yyyy-MM-dd") : DateTime.MinValue.ToString("yyyy-MM-dd")),
                                            VremePocetka = d.TryGetProperty("vremePocetka", out var vremePocetkaProp) ? vremePocetkaProp.GetString() ?? "" : "",
                                            VremeZavrsetka = d.TryGetProperty("vremeZavrsetka", out var vremeZavrsetkaProp) ? vremeZavrsetkaProp.GetString() ?? "" : "",
                                            Opis = d.TryGetProperty("opis", out var opisProp) ? opisProp.GetString() ?? "" : "",
                                            Naziv = d.TryGetProperty("naziv", out var nazivProp) ? nazivProp.GetString() ?? "" : "",
                                            // Prazni nizovi za prijavljene podatke
                                            PrijavljeniDobavljaci = new List<string>(),
                                            PrijavljeniResursi = new List<Event.ResourceRegistration>()
                                        }).ToList();
                                        updateOperations.Add(updateDefinition.Set("Dani", convertedDani));
                                    }
                                }
                            }
                            break;
                        case "vremepocetka":
                            updateOperations.Add(updateDefinition.Set("VremePocetka", update.Value.ToString()));
                            break;
                        case "kapacitet":
                            if (int.TryParse(update.Value.ToString(), out var kapacitet))
                                updateOperations.Add(updateDefinition.Set("Kapacitet", kapacitet));
                            break;
                        case "dobavljacikategorije":
                            if (update.Value is JsonElement kategorijeElement && kategorijeElement.ValueKind == JsonValueKind.Array)
                            {
                                var kategorije = kategorijeElement.EnumerateArray()
                                    .Select(item => item.GetString())
                                    .Where(s => !string.IsNullOrEmpty(s))
                                    .ToList();
                                updateOperations.Add(updateDefinition.Set("DobavljaciKategorije", kategorije));
                            }
                            break;
                        case "lokacije":
                            if (update.Value is JsonElement lokacijeElement && lokacijeElement.ValueKind == JsonValueKind.Array)
                            {
                                var convertedLokacije = lokacijeElement.EnumerateArray().Select(l => new Event.LokacijaInfo
                                {
                                    Grad = l.TryGetProperty("grad", out var gradProp) ? gradProp.GetString() ?? "" : "",
                                    Mapa = l.TryGetProperty("mapa", out var mapaProp) ? mapaProp.GetString() ?? "" : "",
                                    Markeri = l.TryGetProperty("markeri", out var markeriProp) && markeriProp.ValueKind == JsonValueKind.Array ? 
                                        markeriProp.EnumerateArray().Select(m => new Event.MarkerInfo {
                                            Lat = m.TryGetProperty("lat", out var latProp) ? latProp.GetDouble() : 0,
                                            Lon = m.TryGetProperty("lon", out var lonProp) ? lonProp.GetDouble() : 0,
                                            Naziv = m.TryGetProperty("naziv", out var nazivProp) ? nazivProp.GetString() ?? "" : "",
                                            Boja = m.TryGetProperty("boja", out var bojaProp) ? bojaProp.GetString() ?? "#ff0000" : "#ff0000",
                                            Velicina = m.TryGetProperty("velicina", out var velicinaProp) ? velicinaProp.GetString() ?? "medium" : "medium",
                                            Oblik = m.TryGetProperty("oblik", out var oblikProp) ? oblikProp.GetString() ?? "default" : "default"
                                        }).ToList() : new List<Event.MarkerInfo>()
                                }).ToList();
                                updateOperations.Add(updateDefinition.Set("Lokacije", convertedLokacije));
                            }
                            break;
                        case "dani":
                            // Ako se datumi menjaju, preskoči ažuriranje dani niza
                            // CleanupSuppliersAfterDateChange će se pobrinuti za čišćenje
                            if (!datesChanged)
                            {
                                if (update.Value is JsonElement daniElement && daniElement.ValueKind == JsonValueKind.Array)
                                {
                                    var convertedDani = daniElement.EnumerateArray().Select(d => new Event.DanInfo
                                    {
                                        Datum = _timeService.ToUtc(d.TryGetProperty("datum", out var datumProp) ? 
                                            datumProp.GetString() ?? DateTime.MinValue.ToString("yyyy-MM-dd") : DateTime.MinValue.ToString("yyyy-MM-dd")),
                                        VremePocetka = d.TryGetProperty("vremePocetka", out var vremePocetkaProp) ? vremePocetkaProp.GetString() ?? "" : "",
                                        VremeZavrsetka = d.TryGetProperty("vremeZavrsetka", out var vremeZavrsetkaProp) ? vremeZavrsetkaProp.GetString() ?? "" : "",
                                        Opis = d.TryGetProperty("opis", out var opisProp) ? opisProp.GetString() ?? "" : "",
                                        Naziv = d.TryGetProperty("naziv", out var nazivProp) ? nazivProp.GetString() ?? "" : "",
                                        PrijavljeniDobavljaci = d.TryGetProperty("prijavljeniDobavljaci", out var prijavljeniProp) && prijavljeniProp.ValueKind == JsonValueKind.Array ? 
                                            prijavljeniProp.EnumerateArray().Select(p => p.GetString()).Where(s => !string.IsNullOrEmpty(s)).ToList() : new List<string>(),
                                        PrijavljeniResursi = d.TryGetProperty("prijavljeniResursi", out var prijavljeniResursiProp) && prijavljeniResursiProp.ValueKind == JsonValueKind.Array ? 
                                            prijavljeniResursiProp.EnumerateArray().Select(r => new Event.ResourceRegistration
                                            {
                                                ResourceId = r.TryGetProperty("resourceId", out var resourceIdProp) ? resourceIdProp.GetString() ?? "" : "",
                                                SupplierId = r.TryGetProperty("supplierId", out var supplierIdProp) ? supplierIdProp.GetString() ?? "" : ""
                                            }).Where(r => !string.IsNullOrEmpty(r.ResourceId) && !string.IsNullOrEmpty(r.SupplierId)).ToList() : new List<Event.ResourceRegistration>()
                                    }).ToList();
                                    updateOperations.Add(updateDefinition.Set("Dani", convertedDani));
                                }
                            }
                            break;
                        case "objavljeno":
                            if (bool.TryParse(update.Value.ToString(), out var objavljeno))
                                updateOperations.Add(updateDefinition.Set("Objavljeno", objavljeno));
                            break;
                                        case "resursi":
                    if (update.Value is JsonElement resursiElement && resursiElement.ValueKind == JsonValueKind.Array)
                    {
                                var convertedResursi = resursiElement.EnumerateArray().Select(r => new Resource
                                {
                                    Id = r.TryGetProperty("id", out var idProp) ? idProp.GetString() ?? "" : "",
                                    Naziv = r.TryGetProperty("naziv", out var nazivProp) ? nazivProp.GetString() ?? "" : "",
                                    DatumOd = r.TryGetProperty("datumOd", out var datumOdProp) ? 
                                        _timeService.ToUtc(DateTime.Parse(datumOdProp.GetString() ?? DateTime.UtcNow.ToString())) : DateTime.UtcNow,
                                    DatumDo = r.TryGetProperty("datumDo", out var datumDoProp) ? 
                                        _timeService.ToUtc(DateTime.Parse(datumDoProp.GetString() ?? DateTime.UtcNow.ToString())) : DateTime.UtcNow,
                                    Dostupnost = r.TryGetProperty("dostupnost", out var dostupnostProp) ? 
                                        dostupnostProp.ValueKind == JsonValueKind.True || 
                                        (dostupnostProp.ValueKind == JsonValueKind.String && bool.Parse(dostupnostProp.GetString() ?? "false")) : false,
                                    Opis = r.TryGetProperty("opis", out var opisProp) ? opisProp.GetString() ?? "" : "",
                                    Tip = r.TryGetProperty("tip", out var tipProp) ? tipProp.GetString() ?? "" : "",
                                    VlasnikId = r.TryGetProperty("vlasnikId", out var vlasnikIdProp) ? vlasnikIdProp.GetString() ?? "" : "",
                                    Slika = r.TryGetProperty("slika", out var slikaProp) ? slikaProp.GetString() ?? "" : "",
                                    Kategorija = r.TryGetProperty("kategorija", out var kategorijaProp) ? kategorijaProp.GetString() ?? "" : ""
                                                        }).ToList();
                        updateOperations.Add(updateDefinition.Set("Resursi", convertedResursi));
                    }
                    break;
                        default:
                            break;
                    }
                }

                if (updateOperations.Any())
                {
                    var combinedUpdate = updateDefinition.Combine(updateOperations);
                    var result = await _eventsCollection.UpdateOneAsync(e => e.Id == id, combinedUpdate);
                    return result.MatchedCount > 0;
                }
                else
                {
                    return false;
                }
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> DeleteAsync(string id)
        {
            var result = await _eventsCollection.DeleteOneAsync(e => e.Id == id);
            return result.DeletedCount > 0;
        }

        public async Task ClearAllAsync()
        {
            await _eventsCollection.DeleteManyAsync(_ => true);
        }

        public async Task<object> FilterEventsAsync(EventFilterRequestDTO filter)
        {
            var filters = new List<FilterDefinition<Event>>();

            //Filtriranje po nazivu dogadjaja
            if (!string.IsNullOrEmpty(filter.Name))
                filters.Add(Builders<Event>.Filter.Regex("Naziv", new BsonRegularExpression(filter.Name, "i")));

            // Filtriranje po lokaciji dogadjaja
            if (!string.IsNullOrEmpty(filter.LocationAddress))
                filters.Add(Builders<Event>.Filter.Regex("Lokacije.Mapa", new BsonRegularExpression(filter.LocationAddress, "i")));
            // Filtriranje po više gradova
            if (filter.Location != null && filter.Location.Any())
                filters.Add(Builders<Event>.Filter.In("Lokacije.Grad", filter.Location));

            // Filtriranje po adresi (ulica/objekat)
            if (!string.IsNullOrEmpty(filter.LocationAddress))
                filters.Add(Builders<Event>.Filter.Regex("Lokacije.Mapa", new BsonRegularExpression(filter.LocationAddress, "i")));

            // Filtriranje po više dobavljačkih kategorija
            if (filter.Resource != null && filter.Resource.Any())
                filters.Add(Builders<Event>.Filter.In("DobavljaciKategorije", filter.Resource));

            //Filtriranje po datumu
           // DateTime danas = DateTime.UtcNow.Date;
            // Ako korisnik nije naveo pocetni datum, uzima se trenutni datum
            // Ovime se sprecava da kada korisnik ne dobije dogadjaje koji su se zavrsili kada unese samo krajnji datum
            //if (filter.StartDateFrom.HasValue)
               // filters.Add(builder.Gte("Dani.Datum", filter.StartDateFrom.Value.Date));
            //else
                //filters.Add(builder.Gte("Dani.Datum", danas));
        
            //if (filter.StartDateTo.HasValue)
                //filters.Add(builder.Lt("Dani.Datum", filter.StartDateTo.Value.AddDays(1)));

            // Pravljenje konacnog filtera
            var combinedFilter = filters.Any() ? Builders<Event>.Filter.And(filters) : Builders<Event>.Filter.Empty;

            // Ukupan broj pogodaka bez paginacije
            var totalCount = await _eventsCollection.CountDocumentsAsync(combinedFilter);

            // Paginirani rezultati ili svi događaji ako je PageSize <= 0
            var query = _eventsCollection.Find(combinedFilter);
            
            if (filter.PageSize > 0)
            {
                query = query.Skip((filter.Page - 1) * filter.PageSize).Limit(filter.PageSize);
            }
            
            var events = await query.ToListAsync();

            return new
            {
                TotalCount = totalCount,
                Page = filter.Page,
                PageSize = filter.PageSize,
                Events = events
            };
        }

        public async Task<List<string>> GetAllCitiesAsync()
        {
            var events = await _eventsCollection.Find(_ => true).ToListAsync();
            return events.SelectMany(e => e.Lokacije ?? new List<Event.LokacijaInfo>())
                         .Select(l => l.Grad)
                         .Where(g => !string.IsNullOrEmpty(g))
                         .Distinct()
                         .ToList();
        }

        public async Task<List<string>> GetAllResourcesAsync()
        {
            var events = await _eventsCollection.Find(_ => true).ToListAsync();
            return events.SelectMany(e => e.DobavljaciKategorije ?? new List<string>())
                         .Distinct()
                         .ToList();
        }

        public async Task<List<EventDto>> GetByIdsAsync(List<string> ids)
        {
            // Filtriraj samo validne ObjectId-jeve
            var objectIds = ids
                .Where(id => MongoDB.Bson.ObjectId.TryParse(id, out _))
                .Select(id => MongoDB.Bson.ObjectId.Parse(id))
                .ToList();
            var filter = Builders<Event>.Filter.In("_id", objectIds);
            var events = await _eventsCollection.Find(filter).ToListAsync();
            return events.Select(e => new EventDto
            {
                Id = e.Id,
                Naziv = e.Naziv,
                Opis = e.Opis,
                Kategorija = e.Kategorija,
                    Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<EventDto.EventImageDto>(),
                    DatumOd = _timeService.ToLocal(e.DatumOd),
                    DatumDo = _timeService.ToLocal(e.DatumDo),
                    VremePocetka = e.VremePocetka,
                    Kapacitet = e.Kapacitet,
                    TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToLocal(dk.Datum),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                    }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                Dani = e.Dani?.Select(d => new EventDto.DanInfo
                {
                    Datum = _timeService.ToLocal(d.Datum),
                    VremePocetka = d.VremePocetka,
                    VremeZavrsetka = d.VremeZavrsetka,
                    Opis = d.Opis,
                    Naziv = d.Naziv ?? string.Empty,
                    PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                    PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                    {
                        ResourceId = r.ResourceId,
                        SupplierId = r.SupplierId
                    }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                }).ToList() ?? new List<EventDto.DanInfo>(),
                KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                    Naziv = pk.Naziv,
                    Aktivnost = pk.Aktivnost,
                    DatumDo = pk.DatumDo,
                    Popust = pk.Popust,
                    TipPopusta = pk.TipPopusta,
                    MaxIskoriscenja = pk.MaxIskoriscenja,
                    BrIskoriscenih = pk.BrIskoriscenih
                }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                Resursi = e.Resursi?.Select(r => new ResourceDto {
                    Id = r.Id,
                    Naziv = r.Naziv,
                    DatumOd = r.DatumOd,
                    DatumDo = r.DatumDo,
                    Dostupnost = r.Dostupnost,
                    Opis = r.Opis,
                    Tip = r.Tip,
                    VlasnikId = r.VlasnikId,
                    Slika = r.Slika,
                    Kategorija = r.Kategorija,
                    Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                    {
                        ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                        Cena = r.Rezervacija.Cena,
                        Kolicina = r.Rezervacija.Kolicina,
                        Rezervisano = r.Rezervacija.Rezervisano
                    } : new ResourceDto.RezervacijaInfo()
                }).ToList() ?? new List<ResourceDto>(),
                Blog = e.Blog ?? string.Empty,
                SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                Objavljeno = e.Objavljeno,
                Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                    Grad = l.Grad,
                    Mapa = l.Mapa,
                    Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                        Lat = m.Lat,
                        Lon = m.Lon,
                        Naziv = m.Naziv,
                        Boja = m.Boja,
                        Velicina = m.Velicina,
                        Oblik = m.Oblik,
                        CustomIcon = m.CustomIcon,
                        IconType = m.IconType
                    }).ToList() ?? new List<EventDto.MarkerInfo>(),
                    Granice = l.Granice ?? new List<object>()
                }).ToList() ?? new List<EventDto.LokacijaInfo>()
            }).ToList();
        }

        public async Task<Event?> GetByIdRawAsync(string id)
        {
            return await _eventsCollection.Find(ev => ev.Id == id).FirstOrDefaultAsync();
        }

        public async Task ReplaceEventAsync(Event ev)
        {
            if (ev.Resursi != null)
            {
                foreach (var res in ev.Resursi)
                {
                    if (string.IsNullOrWhiteSpace(res.VlasnikId))
                        res.VlasnikId = null;
                }
            }
            await _eventsCollection.ReplaceOneAsync(e => e.Id == ev.Id, ev);
        }

        public async Task<bool> RequestResourceFromSupplierAsync(string eventId, string supplierId, List<string> resourceIds)
        {
            try
            {
                // Dohvati event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Dohvati supplier-a
                var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
                var supplier = await usersCollection.Find(u => u.Id == supplierId).FirstOrDefaultAsync();
                if (supplier == null) return false;

                // Dohvati resurse iz supplier-ovih kreiranih resursa
                var selectedResources = supplier.KreiraniResursi?
                    .Where(r => resourceIds.Contains(r.Id))
                    .ToList() ?? new List<Resource>();

                if (!selectedResources.Any())
                {
                    return false; // Nema izabranih resursa
                }

                // Dodaj resurse u event ako već nisu tu
                if (ev.Resursi == null)
                    ev.Resursi = new List<Resource>();

                foreach (var resource in selectedResources)
                {
                    var existingResource = ev.Resursi.FirstOrDefault(r => r.Id == resource.Id);
                    if (existingResource == null)
                    {
                        // Postavi VlasnikId na supplier-ov ID
                        resource.VlasnikId = supplierId;
                        ev.Resursi.Add(resource);
                    }
                }

                // Dodaj event u supplier-ovu listu prijavljenih eventova ako već nije tu
                if (supplier.PrijavljeniEventovi == null)
                    supplier.PrijavljeniEventovi = new List<string>();

                if (!supplier.PrijavljeniEventovi.Contains(eventId))
                {
                    supplier.PrijavljeniEventovi.Add(eventId);
                }

                // Ažuriraj event
                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);

                // Ažuriraj supplier-a
                await usersCollection.ReplaceOneAsync(u => u.Id == supplierId, supplier);

                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> ApplyResourceToEventAsync(string eventId, string resourceId, List<int> dayIndexes)
        {
            try
            {
                // Dohvati event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Dohvati resurs
                var resourcesCollection = _eventsCollection.Database.GetCollection<Resource>("Resources");
                var resource = await resourcesCollection.Find(r => r.Id == resourceId).FirstOrDefaultAsync();
                if (resource == null) return false;

                // Dohvati supplier-a
                var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
                var supplier = await usersCollection.Find(u => u.Id == resource.VlasnikId).FirstOrDefaultAsync();
                if (supplier == null) return false;

                // Dodaj resurs u event ako već nije tu
                if (ev.Resursi == null)
                    ev.Resursi = new List<Resource>();

                var existingResource = ev.Resursi.FirstOrDefault(r => r.Id == resourceId);
                if (existingResource == null)
                {
                    ev.Resursi.Add(resource);
                }

                // Dodaj registraciju resursa u odabrane dane
                if (ev.Dani != null && dayIndexes.Any())
                {
                    foreach (var dayIndex in dayIndexes)
                    {
                        if (dayIndex >= 0 && dayIndex < ev.Dani.Count)
                        {
                            if (ev.Dani[dayIndex].PrijavljeniResursi == null)
                                ev.Dani[dayIndex].PrijavljeniResursi = new List<Event.ResourceRegistration>();

                            // Dodaj registraciju resursa
                            ev.Dani[dayIndex].PrijavljeniResursi.Add(new Event.ResourceRegistration
                            {
                                ResourceId = resourceId,
                                SupplierId = resource.VlasnikId
                            });

                            // Dodaj supplier-a u PrijavljeniDobavljaci ako već nije tu
                            if (ev.Dani[dayIndex].PrijavljeniDobavljaci == null)
                                ev.Dani[dayIndex].PrijavljeniDobavljaci = new List<string>();

                            if (!ev.Dani[dayIndex].PrijavljeniDobavljaci.Contains(resource.VlasnikId))
                            {
                                ev.Dani[dayIndex].PrijavljeniDobavljaci.Add(resource.VlasnikId);
                            }
                        }
                    }
                }

                // Dodaj event u supplier-ovu listu prijavljenih eventova ako već nije tu
                if (supplier.PrijavljeniEventovi == null)
                    supplier.PrijavljeniEventovi = new List<string>();

                if (!supplier.PrijavljeniEventovi.Contains(eventId))
                {
                    supplier.PrijavljeniEventovi.Add(eventId);
                }

                // Ažuriraj event
                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);

                // Ažuriraj supplier-a
                await usersCollection.ReplaceOneAsync(u => u.Id == resource.VlasnikId, supplier);

                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> RemoveSupplierFromEventDaysAsync(string eventId, string supplierId)
        {
            try
            {
                // Dohvati event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Ukloni sve registracije resursa ovog supplier-a iz svih dana
                if (ev.Dani != null)
                {
                    foreach (var dan in ev.Dani)
                    {
                        if (dan.PrijavljeniResursi != null)
                        {
                            dan.PrijavljeniResursi = dan.PrijavljeniResursi
                                .Where(r => r.SupplierId != supplierId)
                                .ToList();
                        }

                        if (dan.PrijavljeniDobavljaci != null && dan.PrijavljeniDobavljaci.Contains(supplierId))
                        {
                            dan.PrijavljeniDobavljaci.Remove(supplierId);
                        }
                    }
                }

                // Ukloni supplierId iz glavne liste PrijavljeniDobavljaci
                if (ev.PrijavljeniDobavljaci != null && ev.PrijavljeniDobavljaci.Contains(supplierId))
                {
                    ev.PrijavljeniDobavljaci.Remove(supplierId);
                }

                // Ukloni resurse ovog supplier-a iz event-a
                if (ev.Resursi != null)
                {
                    ev.Resursi = ev.Resursi.Where(r => r.VlasnikId != supplierId).ToList();
                }

                // Ažuriraj event
                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> RemoveEventFromSupplierAsync(string supplierId, string eventId)
        {
            try
            {
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Ukloni sve registracije resursa ovog supplier-a iz svih dana
                if (ev.Dani != null)
                {
                    foreach (var dan in ev.Dani)
                    {
                        if (dan.PrijavljeniResursi != null)
                        {
                            dan.PrijavljeniResursi = dan.PrijavljeniResursi
                                .Where(r => r.SupplierId != supplierId)
                                .ToList();
                        }

                        if (dan.PrijavljeniDobavljaci != null && dan.PrijavljeniDobavljaci.Contains(supplierId))
                        {
                            dan.PrijavljeniDobavljaci.Remove(supplierId);
                        }
                    }
                }

                // Ukloni sve resurse tog supplier-a
                if (ev.Resursi != null)
                {
                    ev.Resursi = ev.Resursi.Where(r => r.VlasnikId != supplierId).ToList();
                }

                // Ukloni eventId iz PrijavljeniEventovi u Users kolekciji
                await _userService.RemoveEventFromSupplierAsync(supplierId, eventId);

                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> UpdateResourceDaysAsync(string eventId, string supplierId, string resourceId, List<int> newDayIndexes)
        {
            try
            {
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Pronađi resurs
                var resource = ev.Resursi?.FirstOrDefault(r => r.Id == resourceId && r.VlasnikId == supplierId);
                if (resource == null) return false;

                // Ukloni registraciju ovog resursa iz svih dana i proveri da li supplier ima još resursa
                if (ev.Dani != null)
                {
                    foreach (var dan in ev.Dani)
                    {
                        if (dan.PrijavljeniResursi != null)
                        {
                            // Ukloni registraciju ovog resursa
                            dan.PrijavljeniResursi = dan.PrijavljeniResursi
                                .Where(r => !(r.ResourceId == resourceId && r.SupplierId == supplierId))
                                .ToList();
                            
                            // Proveri da li supplier ima još resursa na ovom danu
                            var remainingResourcesForSupplierOnDay = dan.PrijavljeniResursi
                                .Where(r => r.SupplierId == supplierId)
                                .ToList();
                            
                            // Ako supplier nema više resursa na ovom danu, ukloni ga iz PrijavljeniDobavljaci
                            if (!remainingResourcesForSupplierOnDay.Any() && dan.PrijavljeniDobavljaci != null)
                            {
                                dan.PrijavljeniDobavljaci.Remove(supplierId);
                            }
                        }
                    }
                }

                // Ako nema novih dana, ukloni resurs potpuno
                if (newDayIndexes == null || newDayIndexes.Count == 0)
                {
                    ev.Resursi = ev.Resursi.Where(r => !(r.Id == resourceId && r.VlasnikId == supplierId)).ToList();
                    
                    // Proveri da li supplier ima još resursa na ovom događaju
                    var remainingResourcesForSupplier = ev.Resursi?.Where(r => r.VlasnikId == supplierId).ToList();
                    if (remainingResourcesForSupplier == null || remainingResourcesForSupplier.Count == 0)
                    {
                        // Ako supplier nema više resursa na ovom događaju, ukloni eventId iz PrijavljeniEventovi
                        await _userService.RemoveEventFromSupplierAsync(supplierId, eventId);
                    }
                }
                else
                {
                    // Dodaj registraciju resursa u nove dane
                    foreach (var dayIndex in newDayIndexes)
                    {
                        if (dayIndex >= 0 && dayIndex < ev.Dani.Count)
                        {
                            if (ev.Dani[dayIndex].PrijavljeniResursi == null)
                                ev.Dani[dayIndex].PrijavljeniResursi = new List<Event.ResourceRegistration>();

                            // Dodaj registraciju resursa
                            ev.Dani[dayIndex].PrijavljeniResursi.Add(new Event.ResourceRegistration
                            {
                                ResourceId = resourceId,
                                SupplierId = supplierId
                            });

                            // Dodaj supplier-a u PrijavljeniDobavljaci ako već nije tu
                            if (ev.Dani[dayIndex].PrijavljeniDobavljaci == null)
                                ev.Dani[dayIndex].PrijavljeniDobavljaci = new List<string>();

                            if (!ev.Dani[dayIndex].PrijavljeniDobavljaci.Contains(supplierId))
                            {
                                ev.Dani[dayIndex].PrijavljeniDobavljaci.Add(supplierId);
                            }
                        }
                    }
                }

                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> AddAdditionalResourcesFromSupplierAsync(string eventId, string supplierId, List<string> resourceIds, List<int> dayIndexes)
        {
            try
            {
                // Dohvati event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                // Dohvati supplier-a
                var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
                var supplier = await usersCollection.Find(u => u.Id == supplierId).FirstOrDefaultAsync();
                if (supplier == null) return false;

                // Dohvati resurse iz supplier-ovih kreiranih resursa koji nisu već u event-u
                var existingResourceIds = ev.Resursi?.Where(r => r.VlasnikId == supplierId).Select(r => r.Id).ToList() ?? new List<string>();
                var newResourceIds = resourceIds.Where(id => !existingResourceIds.Contains(id)).ToList();

                if (!newResourceIds.Any())
                {
                    return false; // Nema novih resursa za dodavanje
                }

                var selectedResources = supplier.KreiraniResursi?
                    .Where(r => newResourceIds.Contains(r.Id))
                    .ToList() ?? new List<Resource>();

                if (!selectedResources.Any())
                {
                    return false; // Nema izabranih resursa
                }

                // Dodaj nove resurse u event
                if (ev.Resursi == null)
                    ev.Resursi = new List<Resource>();

                foreach (var resource in selectedResources)
                {
                    // Postavi VlasnikId na supplier-ov ID
                    resource.VlasnikId = supplierId;
                    ev.Resursi.Add(resource);
                }

                // Dodaj registraciju resursa u odabrane dane
                if (ev.Dani != null && dayIndexes.Any())
                {
                    foreach (var dayIndex in dayIndexes)
                    {
                        if (dayIndex >= 0 && dayIndex < ev.Dani.Count)
                        {
                            if (ev.Dani[dayIndex].PrijavljeniResursi == null)
                                ev.Dani[dayIndex].PrijavljeniResursi = new List<Event.ResourceRegistration>();

                            // Dodaj registraciju za svaki resurs
                            foreach (var resource in selectedResources)
                            {
                                ev.Dani[dayIndex].PrijavljeniResursi.Add(new Event.ResourceRegistration
                                {
                                    ResourceId = resource.Id,
                                    SupplierId = supplierId
                                });
                            }

                            // Dodaj supplier-a u PrijavljeniDobavljaci ako već nije tu
                            if (ev.Dani[dayIndex].PrijavljeniDobavljaci == null)
                                ev.Dani[dayIndex].PrijavljeniDobavljaci = new List<string>();

                            if (!ev.Dani[dayIndex].PrijavljeniDobavljaci.Contains(supplierId))
                            {
                                ev.Dani[dayIndex].PrijavljeniDobavljaci.Add(supplierId);
                            }
                        }
                    }
                }

                // Dodaj event u supplier-ovu listu prijavljenih eventova ako već nije tu
                if (supplier.PrijavljeniEventovi == null)
                    supplier.PrijavljeniEventovi = new List<string>();

                if (!supplier.PrijavljeniEventovi.Contains(eventId))
                {
                    supplier.PrijavljeniEventovi.Add(eventId);
                }

                // Ažuriraj event
                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);

                // Ažuriraj supplier-a
                await usersCollection.ReplaceOneAsync(u => u.Id == supplierId, supplier);

                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        private async Task CleanupSuppliersAfterDateChange(string eventId, string dateField, string newDateValue)
        {
            try
            {
                // Dohvati trenutni event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return;

                // Dohvati trenutne datume
                var currentDatumOd = ev.DatumOd;
                var currentDatumDo = ev.DatumDo;

                // Odredi nove datume
                DateTime newDatumOd = currentDatumOd;
                DateTime newDatumDo = currentDatumDo;

                if (dateField == "datumOd")
                {
                    newDatumOd = _timeService.ToUtc(newDateValue);
                }
                else if (dateField == "datumDo")
                {
                    newDatumDo = _timeService.ToUtc(newDateValue);
                }

                // Ako se datumi nisu promenili, nema potrebe za čišćenjem
                if (currentDatumOd == newDatumOd && currentDatumDo == newDatumDo)
                {
                    return;
                }

                // KOMPLETNO ČIŠĆENJE - Ukloni sve dobavljače i resurse kada se promene datumi
                
                // 1. Dohvati sve supplier-e koji su prijavljeni na event
                var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
                var suppliersToCheck = new List<string>();

                if (ev.Resursi != null)
                {
                    suppliersToCheck = ev.Resursi.Select(r => r.VlasnikId).Distinct().ToList();
                }

                // 2. Ukloni eventId iz PrijavljeniEventovi za sve supplier-e
                foreach (var supplierId in suppliersToCheck)
                {
                    await _userService.RemoveEventFromSupplierAsync(supplierId, eventId);
                }

                // 3. Očisti sve resurse iz event-a
                ev.Resursi?.Clear();

                // 4. Očisti PrijavljeniDobavljaci i PrijavljeniResursi iz svih dana
                if (ev.Dani != null)
                {
                    foreach (var dan in ev.Dani)
                    {
                        dan.PrijavljeniDobavljaci?.Clear();
                        dan.PrijavljeniResursi?.Clear();
                    }
                }

                // 5. Ažuriraj event u bazi
                await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
            }
            catch (Exception ex)
            {
                // Log error but don't throw to avoid breaking the main update
                Console.WriteLine($"Error in CleanupSuppliersAfterDateChange: {ex.Message}");
            }
        }

        public async Task<bool> UpdateEventImagesAsync(string eventId, List<EventDto.EventImageDto> newImages)
        {
            try
            {
                // Dohvati trenutni event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null)
                    return false;

                // Proveri veličinu base64 stringova (10MB limit)
                const int MAX_BASE64_SIZE = 10 * 1024 * 1024; // 10MB u bajtovima
                foreach (var image in newImages)
                {
                    if (image.Base64.Length > MAX_BASE64_SIZE)
                    {
                        Console.WriteLine($"Image too large: {image.Base64.Length} bytes");
                        return false;
                    }
                }

                // Konvertuj DTO slike u EventImage objekte
                var eventImages = newImages?.Select(img => new Event.EventImage
                {
                    Base64 = img.Base64,
                    Banner = img.Banner
                }).ToList() ?? new List<Event.EventImage>();

                // Ažuriraj slike u event-u
                ev.Slike = eventImages;

                // Sačuvaj promene u bazi
                var result = await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
                return result.MatchedCount > 0;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<List<EventDto>> GetTopSellingEventsAsync(int limit = 10)
        {
            try
            {
                // Dohvati sve događaje
                var allEvents = await _eventsCollection.Find(_ => true).ToListAsync();
                
                // Izračunaj broj prodatih karata za svaki događaj
                var eventsWithTicketCount = allEvents.Select(e => new
                {
                    Event = e,
                    TicketCount = e.KupljeneKarte?.Count ?? 0
                })
                .Where(x => x.TicketCount > 0) // Samo događaji sa prodatim kartama
                .OrderByDescending(x => x.TicketCount)
                .Take(limit)
                .Select(x => x.Event)
                .ToList();

                // Konvertuj u DTO
                return eventsWithTicketCount.Select(e => new EventDto
                {
                    Id = e.Id,
                    Naziv = e.Naziv,
                    Opis = e.Opis,
                    Kategorija = e.Kategorija,
                    Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<EventDto.EventImageDto>(),
                    DatumOd = _timeService.ToLocal(e.DatumOd),
                    DatumDo = _timeService.ToLocal(e.DatumDo),
                    VremePocetka = e.VremePocetka,
                    Kapacitet = e.Kapacitet,
                    TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToLocal(dk.Datum),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                    }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                    DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                    Dani = e.Dani?.Select(d => new EventDto.DanInfo
                    {
                        Datum = _timeService.ToLocal(d.Datum),
                        VremePocetka = d.VremePocetka,
                        VremeZavrsetka = d.VremeZavrsetka,
                        Opis = d.Opis,
                        Naziv = d.Naziv ?? string.Empty,
                        PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                        PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                        {
                            ResourceId = r.ResourceId,
                            SupplierId = r.SupplierId
                        }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                    }).ToList() ?? new List<EventDto.DanInfo>(),
                    KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                    PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                        Naziv = pk.Naziv,
                        Aktivnost = pk.Aktivnost,
                        DatumDo = pk.DatumDo,
                        Popust = pk.Popust,
                        TipPopusta = pk.TipPopusta,
                        MaxIskoriscenja = pk.MaxIskoriscenja,
                        BrIskoriscenih = pk.BrIskoriscenih
                    }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                    Resursi = e.Resursi?.Select(r => new ResourceDto {
                        Id = r.Id,
                        Naziv = r.Naziv,
                        DatumOd = r.DatumOd,
                        DatumDo = r.DatumDo,
                        Dostupnost = r.Dostupnost,
                        Opis = r.Opis,
                        Tip = r.Tip,
                        VlasnikId = r.VlasnikId,
                        Slika = r.Slika,
                        Kategorija = r.Kategorija,
                        Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                        {
                            ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                            Cena = r.Rezervacija.Cena,
                            Kolicina = r.Rezervacija.Kolicina,
                            Rezervisano = r.Rezervacija.Rezervisano
                        } : new ResourceDto.RezervacijaInfo()
                    }).ToList() ?? new List<ResourceDto>(),
                    Blog = e.Blog ?? string.Empty,
                    SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                    Objavljeno = e.Objavljeno,
                    Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                        Grad = l.Grad,
                        Mapa = l.Mapa,
                        Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                            Lat = m.Lat,
                            Lon = m.Lon,
                            Naziv = m.Naziv,
                            Boja = m.Boja,
                            Velicina = m.Velicina,
                            Oblik = m.Oblik
                        }).ToList() ?? new List<EventDto.MarkerInfo>(),
                        Granice = l.Granice ?? new List<object>()
                    }).ToList() ?? new List<EventDto.LokacijaInfo>()
                }).ToList();
            }
            catch (Exception ex)
            {
                return new List<EventDto>();
            }
        }

        public async Task<List<EventDto>> GetSimilarEventsAsync(string eventId, int limit = 5)
        {
            try
            {
                
                // Dohvati trenutni događaj
                var currentEvent = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (currentEvent == null)
                {
                    return new List<EventDto>();
                }

                if (currentEvent.Lokacije != null && currentEvent.Lokacije.Count > 0)
                {
                    foreach (var lokacija in currentEvent.Lokacije)
                    {
                        Console.WriteLine($"  - Lokacija: {lokacija.Grad}");
                    }
                }

                var filters = new List<FilterDefinition<Event>>();

                // Filter po kategoriji (isti tip događaja)
                if (!string.IsNullOrEmpty(currentEvent.Kategorija))
                {
                    var categoryFilter = Builders<Event>.Filter.Eq(e => e.Kategorija, currentEvent.Kategorija);
                    filters.Add(categoryFilter);
                }

                // Filter po lokaciji (isti grad ili region)
                if (currentEvent.Lokacije != null && currentEvent.Lokacije.Count > 0)
                {
                    var cities = currentEvent.Lokacije.Select(l => l.Grad).Where(g => !string.IsNullOrEmpty(g)).ToList();
                    if (cities.Count > 0)
                    {
                        var locationFilter = Builders<Event>.Filter.ElemMatch(e => e.Lokacije, 
                            l => cities.Contains(l.Grad));
                        filters.Add(locationFilter);
                    }
                }

                // Kombinuj filtere sa OR (tražimo događaje koji su ILI iste kategorije ILI iste lokacije)
                var combinedFilter = Builders<Event>.Filter.Empty;
                if (filters.Count > 0)
                {
                    if (filters.Count == 1)
                    {
                        combinedFilter = filters[0];
                    }
                    else
                    {
                        combinedFilter = Builders<Event>.Filter.Or(filters);
                    }
                }

                // Dodaj filtere za objavljene događaje, buduće datume i isključi trenutni događaj
                var publishedFilter = Builders<Event>.Filter.Eq(e => e.Objavljeno, true);
                var futureDateFilter = Builders<Event>.Filter.Gte(e => e.DatumOd, DateTime.Now);
                var notCurrentEventFilter = Builders<Event>.Filter.Ne(e => e.Id, eventId);

                var finalFilter = Builders<Event>.Filter.And(combinedFilter, publishedFilter, futureDateFilter, notCurrentEventFilter);

                // Dohvati slične događaje
                var similarEvents = await _eventsCollection.Find(finalFilter)
                    .Limit(limit)
                    .ToListAsync();

                Console.WriteLine($"Found {similarEvents.Count} similar events");

                // Konvertuj u DTO
                return similarEvents.Select(e => new EventDto
                {
                    Id = e.Id,
                    Naziv = e.Naziv,
                    Opis = e.Opis,
                    Kategorija = e.Kategorija,
                    Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<EventDto.EventImageDto>(),
                    DatumOd = _timeService.ToLocal(e.DatumOd),
                    DatumDo = _timeService.ToLocal(e.DatumDo),
                    VremePocetka = e.VremePocetka,
                    Kapacitet = e.Kapacitet,
                    TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToLocal(dk.Datum),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                    }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                    DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                    Dani = e.Dani?.Select(d => new EventDto.DanInfo
                    {
                        Datum = _timeService.ToLocal(d.Datum),
                        VremePocetka = d.VremePocetka,
                        VremeZavrsetka = d.VremeZavrsetka,
                        Opis = d.Opis,
                        Naziv = d.Naziv ?? string.Empty,
                        PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                        PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                        {
                            ResourceId = r.ResourceId,
                            SupplierId = r.SupplierId
                        }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                    }).ToList() ?? new List<EventDto.DanInfo>(),
                    KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                    PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                        Naziv = pk.Naziv,
                        Aktivnost = pk.Aktivnost,
                        DatumDo = pk.DatumDo,
                        Popust = pk.Popust,
                        TipPopusta = pk.TipPopusta,
                        MaxIskoriscenja = pk.MaxIskoriscenja,
                        BrIskoriscenih = pk.BrIskoriscenih
                    }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                    Resursi = e.Resursi?.Select(r => new ResourceDto {
                        Id = r.Id,
                        Naziv = r.Naziv,
                        DatumOd = r.DatumOd,
                        DatumDo = r.DatumDo,
                        Dostupnost = r.Dostupnost,
                        Opis = r.Opis,
                        Tip = r.Tip,
                        VlasnikId = r.VlasnikId,
                        Slika = r.Slika,
                        Kategorija = r.Kategorija,
                        Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                        {
                            ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                            Cena = r.Rezervacija.Cena,
                            Kolicina = r.Rezervacija.Kolicina,
                            Rezervisano = r.Rezervacija.Rezervisano
                        } : new ResourceDto.RezervacijaInfo()
                    }).ToList() ?? new List<ResourceDto>(),
                    Blog = e.Blog ?? string.Empty,
                    SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                    Objavljeno = e.Objavljeno,
                    Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                        Grad = l.Grad,
                        Mapa = l.Mapa,
                        Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                            Lat = m.Lat,
                            Lon = m.Lon,
                            Naziv = m.Naziv,
                            Boja = m.Boja,
                            Velicina = m.Velicina,
                            Oblik = m.Oblik
                        }).ToList() ?? new List<EventDto.MarkerInfo>(),
                        Granice = l.Granice ?? new List<object>()
                    }).ToList() ?? new List<EventDto.LokacijaInfo>()
                }).ToList();
            }
            catch (Exception ex)
            {
                return new List<EventDto>();
            }
        }

        public async Task<List<EventDto>> GetPersonalizedRecommendationsAsync(User user)
        {
            try
            {
                var preferences = user.KorisnikovePreferencije;
                
                if (preferences == null)
                {
                    return await GetTopSellingEventsAsync(10);
                }
                
                if (preferences.VrsteDogadjaja != null)
                {
                    foreach (var vrsta in preferences.VrsteDogadjaja)
                    {
                        Console.WriteLine($"  - {vrsta}");
                    }
                }
                
                if (preferences.MestoDogadjaja != null)
                {
                    foreach (var mesto in preferences.MestoDogadjaja)
                    {
                        Console.WriteLine($"  - {mesto}");
                    }
                }

                var filter = Builders<Event>.Filter.Empty;
                var filters = new List<FilterDefinition<Event>>();

                // Filter po kategorijama događaja
                if (preferences.VrsteDogadjaja != null && preferences.VrsteDogadjaja.Count > 0)
                {
                    var categoryFilter = Builders<Event>.Filter.In(e => e.Kategorija, preferences.VrsteDogadjaja);
                    filters.Add(categoryFilter);
                }

                // Filter po lokacijama
                if (preferences.MestoDogadjaja != null && preferences.MestoDogadjaja.Count > 0)
                {
                    // Koristi ElemMatch za filtriranje unutar niza objekata
                    var locationFilter = Builders<Event>.Filter.ElemMatch(e => e.Lokacije, 
                        l => preferences.MestoDogadjaja.Contains(l.Grad));
                    filters.Add(locationFilter);
                }

                // Kombinuj filtere sa OR umesto AND
                if (filters.Count > 0)
                {
                    if (filters.Count == 1)
                    {
                        filter = filters[0];
                    }
                    else
                    {
                        filter = Builders<Event>.Filter.Or(filters);
                    }
                }
                else
                {
                    return await GetTopSellingEventsAsync(10);
                }

                // Dodaj filter za objavljene događaje i buduće datume
                var publishedFilter = Builders<Event>.Filter.Eq(e => e.Objavljeno, true);
                var futureDateFilter = Builders<Event>.Filter.Gte(e => e.DatumOd, DateTime.Now);
                
                filter = Builders<Event>.Filter.And(filter, publishedFilter, futureDateFilter);

                // Dohvati događaje koji odgovaraju preferencijama
                var matchingEvents = await _eventsCollection.Find(filter).ToListAsync();
                
                // Debug: proveri sve događaje u bazi
                var allEvents = await _eventsCollection.Find(Builders<Event>.Filter.Empty).ToListAsync();
                foreach (var evt in allEvents)
                {
                    Console.WriteLine($"Event: {evt.Naziv} - Kategorija: {evt.Kategorija} - Objavljeno: {evt.Objavljeno}");
                    if (evt.Lokacije != null && evt.Lokacije.Count > 0)
                    {
                        foreach (var lokacija in evt.Lokacije)
                        {
                            Console.WriteLine($"  - Lokacija: {lokacija.Grad}");
                        }
                    }
                }
                
                // Ako nema događaja koji odgovaraju preferencijama, vrati top 10
                if (!matchingEvents.Any())
                {
                    return await GetTopSellingEventsAsync(10);
                }

                // Sortiraj po broju prodatih karata (prioritet) i datumu
                var sortedEvents = matchingEvents
                    .OrderByDescending(e => e.KupljeneKarte?.Count ?? 0)
                    .ThenBy(e => e.DatumOd)
                    .Take(10)
                    .ToList();

                // Konvertuj u DTO
                return sortedEvents.Select(e => new EventDto
                {
                    Id = e.Id,
                    Naziv = e.Naziv,
                    Opis = e.Opis,
                    Kategorija = e.Kategorija,
                    Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<EventDto.EventImageDto>(),
                    DatumOd = _timeService.ToLocal(e.DatumOd),
                    DatumDo = _timeService.ToLocal(e.DatumDo),
                    VremePocetka = e.VremePocetka,
                    Kapacitet = e.Kapacitet,
                    TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToLocal(dk.Datum),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                    }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                    DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                    Dani = e.Dani?.Select(d => new EventDto.DanInfo
                    {
                        Datum = _timeService.ToLocal(d.Datum),
                        VremePocetka = d.VremePocetka,
                        VremeZavrsetka = d.VremeZavrsetka,
                        Opis = d.Opis,
                        Naziv = d.Naziv ?? string.Empty,
                        PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                        PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                        {
                            ResourceId = r.ResourceId,
                            SupplierId = r.SupplierId
                        }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                    }).ToList() ?? new List<EventDto.DanInfo>(),
                    KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                    PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                        Naziv = pk.Naziv,
                        Aktivnost = pk.Aktivnost,
                        DatumDo = pk.DatumDo,
                        Popust = pk.Popust,
                        TipPopusta = pk.TipPopusta,
                        MaxIskoriscenja = pk.MaxIskoriscenja,
                        BrIskoriscenih = pk.BrIskoriscenih
                    }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                    Resursi = e.Resursi?.Select(r => new ResourceDto {
                        Id = r.Id,
                        Naziv = r.Naziv,
                        DatumOd = r.DatumOd,
                        DatumDo = r.DatumDo,
                        Dostupnost = r.Dostupnost,
                        Opis = r.Opis,
                        Tip = r.Tip,
                        VlasnikId = r.VlasnikId,
                        Slika = r.Slika,
                        Kategorija = r.Kategorija,
                        Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                        {
                            ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                            Cena = r.Rezervacija.Cena,
                            Kolicina = r.Rezervacija.Kolicina,
                            Rezervisano = r.Rezervacija.Rezervisano
                        } : new ResourceDto.RezervacijaInfo()
                    }).ToList() ?? new List<ResourceDto>(),
                    Blog = e.Blog ?? string.Empty,
                    SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                    Objavljeno = e.Objavljeno,
                    Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                        Grad = l.Grad,
                        Mapa = l.Mapa,
                        Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                            Lat = m.Lat,
                            Lon = m.Lon,
                            Naziv = m.Naziv,
                            Boja = m.Boja,
                            Velicina = m.Velicina,
                            Oblik = m.Oblik
                        }).ToList() ?? new List<EventDto.MarkerInfo>(),
                        Granice = l.Granice ?? new List<object>()
                    }).ToList() ?? new List<EventDto.LokacijaInfo>()
                }).ToList();
            }
            catch (Exception ex)
            {
                return await GetTopSellingEventsAsync(10);
            }
        }

        public async Task<List<EventDto>> GetSimilarEventsToCartAsync(string userId, int limit = 6)
        {
            try
            {
                // Dohvati korisnika i njegovu korpu
                var usersCollection = _eventsCollection.Database.GetCollection<User>("Users");
                var user = await usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
                if (user == null || user.Korpa == null || user.Korpa.Count == 0)
                {
                    return await GetTopSellingEventsAsync(limit);
                }

                // Dohvati sve događaje iz korpe
                var cartEventIds = user.Korpa.Select(item => item.EventId).Distinct().ToList();
                var cartEvents = await GetByIdsAsync(cartEventIds);
                
                if (!cartEvents.Any())
                {
                    return await GetTopSellingEventsAsync(limit);
                }

                // Analiziraj događaje u korpi da pronađeš zajedničke karakteristike
                var categories = cartEvents.Select(e => e.Kategorija).Where(c => !string.IsNullOrEmpty(c)).Distinct().ToList();
                var cities = new List<string>();
                var priceRanges = new List<(decimal min, decimal max)>();

                foreach (var ev in cartEvents)
                {
                    // Dodaj gradove iz lokacija
                    if (ev.Lokacije != null)
                    {
                        foreach (var loc in ev.Lokacije)
                        {
                            if (!string.IsNullOrEmpty(loc.Grad) && !cities.Contains(loc.Grad))
                            {
                                cities.Add(loc.Grad);
                            }
                        }
                    }

                    // Analiziraj cene karata
                    if (ev.TipoviUlaznica != null && ev.TipoviUlaznica.Any())
                    {
                        var prices = new List<decimal>();
                        foreach (var tip in ev.TipoviUlaznica)
                        {
                            if (tip.BundleKarta != null && tip.BundleKarta.Cena > 0)
                            {
                                prices.Add(tip.BundleKarta.Cena);
                            }
                            if (tip.DnevneKarte != null)
                            {
                                var dnevneCene = tip.DnevneKarte.Where(dk => dk.Cena > 0).Select(dk => dk.Cena);
                                prices.AddRange(dnevneCene);
                            }
                        }
                        
                        if (prices.Any())
                        {
                            priceRanges.Add((prices.Min(), prices.Max()));
                        }
                    }
                }

                // Kreiraj filter za slične događaje
                var filter = Builders<Event>.Filter.And(
                    Builders<Event>.Filter.Eq("Objavljeno", true),
                    Builders<Event>.Filter.Nin("_id", cartEventIds.Select(id => MongoDB.Bson.ObjectId.Parse(id)).ToList())
                );

                // Kreiraj OR filter za kategorije i gradove
                var orFilters = new List<FilterDefinition<Event>>();

                // Dodaj filter za kategorije ako postoje
                if (categories.Any())
                {
                    var categoryFilter = Builders<Event>.Filter.In("Kategorija", categories);
                    orFilters.Add(categoryFilter);
                }

                // Dodaj filter za gradove ako postoje
                if (cities.Any())
                {
                    var cityFilter = Builders<Event>.Filter.ElemMatch("Lokacije", 
                        Builders<Event.LokacijaInfo>.Filter.In("Grad", cities));
                    orFilters.Add(cityFilter);
                }

                // Ako ima OR filtera, dodaj ih u glavni filter
                if (orFilters.Any())
                {
                    var orFilter = Builders<Event>.Filter.Or(orFilters);
                    filter = Builders<Event>.Filter.And(filter, orFilter);
                }

                // Dohvati slične događaje
                var similarEvents = await _eventsCollection.Find(filter)
                    .Limit(limit * 2) // Dohvati više za bolji izbor
                    .ToListAsync();

                // Sortiraj po relevantnosti (kategorija, lokacija, cena)
                var scoredEvents = similarEvents.Select(e => new
                {
                    Event = e,
                    Score = CalculateSimilarityScore(e, categories, cities, priceRanges)
                })
                .OrderByDescending(x => x.Score)
                .Take(limit)
                .Select(x => x.Event)
                .ToList();

                // Konvertuj u DTO
                return scoredEvents.Select(e => new EventDto
                {
                    Id = e.Id,
                    Naziv = e.Naziv,
                    Opis = e.Opis,
                    Kategorija = e.Kategorija,
                    Slike = e.Slike?.Select(s => new EventDto.EventImageDto
                    {
                        Base64 = s.Base64,
                        Banner = s.Banner
                    }).ToList() ?? new List<EventDto.EventImageDto>(),
                    DatumOd = _timeService.ToLocal(e.DatumOd),
                    DatumDo = _timeService.ToLocal(e.DatumDo),
                    VremePocetka = e.VremePocetka,
                    Kapacitet = e.Kapacitet,
                    TipoviUlaznica = e.TipoviUlaznica?.Select(t => new EventDto.TipUlazniceDto
                    {
                        Tip = t.Tip,
                        BundleKarta = t.BundleKarta != null ? new EventDto.BundleKartaDto
                        {
                            Cena = t.BundleKarta.Cena,
                            Kolicina = t.BundleKarta.Kolicina,
                            BrKupljenihKarata = t.BundleKarta.BrKupljenihKarata,
                        Aktivna = t.BundleKarta.Aktivna
                        } : null,
                        DnevneKarte = t.DnevneKarte?.Select(dk => new EventDto.DnevnaKartaDto
                        {
                            Dan = dk.Dan,
                            Datum = _timeService.ToLocal(dk.Datum),
                            Cena = dk.Cena,
                            Kolicina = dk.Kolicina,
                            BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                        }).ToList() ?? new List<EventDto.DnevnaKartaDto>()
                    }).ToList() ?? new List<EventDto.TipUlazniceDto>(),
                    DobavljaciKategorije = e.DobavljaciKategorije ?? new List<string>(),
                    Dani = e.Dani?.Select(d => new EventDto.DanInfo
                    {
                        Datum = _timeService.ToLocal(d.Datum),
                        VremePocetka = d.VremePocetka,
                        VremeZavrsetka = d.VremeZavrsetka,
                        Opis = d.Opis,
                        Naziv = d.Naziv ?? string.Empty,
                        PrijavljeniDobavljaci = d.PrijavljeniDobavljaci ?? new List<string>(),
                        PrijavljeniResursi = d.PrijavljeniResursi?.Select(r => new EventDto.ResourceRegistrationDto
                        {
                            ResourceId = r.ResourceId,
                            SupplierId = r.SupplierId
                        }).ToList() ?? new List<EventDto.ResourceRegistrationDto>()
                    }).ToList() ?? new List<EventDto.DanInfo>(),
                    KupljeneKarte = e.KupljeneKarte ?? new List<string>(),
                    PromoKodovi = e.PromoKodovi?.Select(pk => new EventDto.PromoKodInfo {
                        Naziv = pk.Naziv,
                        Aktivnost = pk.Aktivnost,
                        DatumDo = pk.DatumDo,
                        Popust = pk.Popust,
                        TipPopusta = pk.TipPopusta,
                        MaxIskoriscenja = pk.MaxIskoriscenja,
                        BrIskoriscenih = pk.BrIskoriscenih
                    }).ToList() ?? new List<EventDto.PromoKodInfo>(),
                    Resursi = e.Resursi?.Select(r => new ResourceDto {
                        Id = r.Id,
                        Naziv = r.Naziv,
                        DatumOd = r.DatumOd,
                        DatumDo = r.DatumDo,
                        Dostupnost = r.Dostupnost,
                        Opis = r.Opis,
                        Tip = r.Tip,
                        VlasnikId = r.VlasnikId,
                        Slika = r.Slika,
                        Kategorija = r.Kategorija,
                        Rezervacija = r.Rezervacija != null ? new ResourceDto.RezervacijaInfo
                        {
                            ZaRezervaciju = r.Rezervacija.ZaRezervaciju,
                            Cena = r.Rezervacija.Cena,
                            Kolicina = r.Rezervacija.Kolicina,
                            Rezervisano = r.Rezervacija.Rezervisano
                        } : new ResourceDto.RezervacijaInfo()
                    }).ToList() ?? new List<ResourceDto>(),
                    Blog = e.Blog ?? string.Empty,
                    SmestajPonuda = e.SmestajPonuda ?? string.Empty,
                    Objavljeno = e.Objavljeno,
                    Lokacije = e.Lokacije?.Select(l => new EventDto.LokacijaInfo {
                        Grad = l.Grad,
                        Mapa = l.Mapa,
                        Markeri = l.Markeri?.Select(m => new EventDto.MarkerInfo {
                            Lat = m.Lat,
                            Lon = m.Lon,
                            Naziv = m.Naziv,
                            Boja = m.Boja,
                            Velicina = m.Velicina,
                            Oblik = m.Oblik
                        }).ToList() ?? new List<EventDto.MarkerInfo>(),
                        Granice = l.Granice ?? new List<object>()
                    }).ToList() ?? new List<EventDto.LokacijaInfo>()
                }).ToList();
            }
            catch (Exception ex)
            {
                return await GetTopSellingEventsAsync(limit);
            }
        }

        private int CalculateSimilarityScore(Event ev, List<string> categories, List<string> cities, List<(decimal min, decimal max)> priceRanges)
        {
            int score = 0;

            // Boduj kategoriju (najvažniji faktor)
            if (categories.Contains(ev.Kategorija))
            {
                score += 10;
            }

            // Boduj lokaciju
            if (ev.Lokacije != null)
            {
                foreach (var loc in ev.Lokacije)
                {
                    if (cities.Contains(loc.Grad))
                    {
                        score += 8;
                        break;
                    }
                }
            }

            // Boduj cenu (ako je u sličnom rangu)
            if (ev.TipoviUlaznica != null && priceRanges.Any())
            {
                var eventPrices = new List<decimal>();
                foreach (var tip in ev.TipoviUlaznica)
                {
                    if (tip.BundleKarta != null && tip.BundleKarta.Cena > 0)
                    {
                        eventPrices.Add(tip.BundleKarta.Cena);
                    }
                    if (tip.DnevneKarte != null)
                    {
                        var dnevneCene = tip.DnevneKarte.Where(dk => dk.Cena > 0).Select(dk => dk.Cena);
                        eventPrices.AddRange(dnevneCene);
                    }
                }
                
                if (eventPrices.Any())
                {
                    var avgEventPrice = eventPrices.Average();
                    foreach (var (min, max) in priceRanges)
                    {
                        if (avgEventPrice >= min && avgEventPrice <= max)
                        {
                            score += 5;
                            break;
                        }
                    }
                }
            }

            // Boduj popularnost (broj kupljenih karata)
            score += ev.KupljeneKarte?.Count ?? 0;

            return score;
        }

        // --- Dodajem metode iz dev grane ---
        public async Task<bool> UpdateResourceRezervacijaAsync(string eventId, string resourceId, Resource.RezervacijaInfo rezervacija)
        {
            try
            {
                // Dohvati trenutni event
                var ev = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null)
                    return false;

                // Pronađi resurs u listi resursa
                var resource = ev.Resursi?.FirstOrDefault(r => r.Id == resourceId);
                if (resource == null)
                    return false;

                // Ažuriraj rezervaciju resursa
                resource.Rezervacija = rezervacija;

                // Sačuvaj promene u bazi
                var result = await _eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
                return result.MatchedCount > 0;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> UpdateTicketTypesAsync(string eventId, List<Event.TipUlaznice> ticketTypes)
        {
            try
            {
                // Dohvati trenutni event da sačuvamo BrKupljenihKarata vrednosti
                var currentEvent = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (currentEvent == null)
                    return false;

                // Preserviraj BrKupljenihKarata vrednosti za postojeće tipove ulaznica
                var updatedTicketTypes = ticketTypes.Select(newTicketType =>
                {
                    var existingTicketType = currentEvent.TipoviUlaznica?.FirstOrDefault(t => t.Tip == newTicketType.Tip);
                    if (existingTicketType != null)
                    {
                        // Preserviraj BrKupljenihKarata ako tip već postoji
                        return new Event.TipUlaznice
                        {
                            Tip = newTicketType.Tip,
                            BundleKarta = newTicketType.BundleKarta != null ? new Event.BundleKarta
                            {
                                Cena = newTicketType.BundleKarta.Cena,
                                Kolicina = newTicketType.BundleKarta.Kolicina,
                                BrKupljenihKarata = newTicketType.BundleKarta.BrKupljenihKarata
                            } : null,
                            DnevneKarte = newTicketType.DnevneKarte?.Select(dk => new Event.DnevnaKarta
                            {
                                Dan = dk.Dan,
                                Datum = _timeService.ToUtc(dk.Datum.ToString("yyyy-MM-dd")),
                                Cena = dk.Cena,
                                Kolicina = dk.Kolicina,
                                BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                            }).ToList() ?? new List<Event.DnevnaKarta>()
                        };
                    }
                    else
                    {
                        // Novi tip ulaznice - BrKupljenihKarata je 0
                        return new Event.TipUlaznice
                        {
                            Tip = newTicketType.Tip,
                            BundleKarta = newTicketType.BundleKarta != null ? new Event.BundleKarta
                            {
                                Cena = newTicketType.BundleKarta.Cena,
                                Kolicina = newTicketType.BundleKarta.Kolicina,
                                BrKupljenihKarata = newTicketType.BundleKarta.BrKupljenihKarata
                            } : null,
                            DnevneKarte = newTicketType.DnevneKarte?.Select(dk => new Event.DnevnaKarta
                            {
                                Dan = dk.Dan,
                                Datum = _timeService.ToUtc(dk.Datum.ToString("yyyy-MM-dd")),
                                Cena = dk.Cena,
                                Kolicina = dk.Kolicina,
                                BrKupljenihKarata = dk.BrKupljenihKarata,
                        Aktivna = dk.Aktivna
                            }).ToList() ?? new List<Event.DnevnaKarta>()
                        };
                    }
                }).ToList();

                // Koristi MongoDB Update.Set za ažuriranje samo TipoviUlaznica polja
                var update = Builders<Event>.Update.Set("TipoviUlaznica", updatedTicketTypes);
                
                var result = await _eventsCollection.UpdateOneAsync(e => e.Id == eventId, update);
                return result.MatchedCount > 0;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> UpdatePromoCodesAsync(string eventId, List<Event.PromoKodInfo> promoCodes)
        {
            try
            {
                var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var update = Builders<Event>.Update.Set(e => e.PromoKodovi, promoCodes);
                var result = await _eventsCollection.UpdateOneAsync(filter, update);
                return result.ModifiedCount > 0;
            }
            catch
            {
                return false;
            }
        }

        public async Task<bool> CalculatePurchasedTicketsAsync(string eventId)
        {
            try
            {
                // Dohvati događaj
                var eventDoc = await _eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (eventDoc == null)
                    return false;

                // Dohvati sve korisnike koji imaju kupljene karte za ovaj događaj
                var database = _eventsCollection.Database;
                var usersCollection = database.GetCollection<User>("Users");
                
                // Filtriraj korisnike koji imaju kupljene karte za ovaj događaj
                var filter = Builders<User>.Filter.ElemMatch(u => u.KupljeneKarte, 
                    ticket => ticket.EventId == eventId);
                
                var users = await usersCollection.Find(filter).ToListAsync();
                
                // Resetuj sve BrKupljenihKarata na 0
                if (eventDoc.TipoviUlaznica != null)
                {
                    foreach (var tip in eventDoc.TipoviUlaznica)
                    {
                        if (tip.BundleKarta != null)
                        {
                            tip.BundleKarta.BrKupljenihKarata = 0;
                        }
                        if (tip.DnevneKarte != null)
                        {
                            foreach (var dnevnaKarta in tip.DnevneKarte)
                            {
                                dnevnaKarta.BrKupljenihKarata = 0;
                            }
                        }
                    }
                }

                // Prođi kroz sve korisnike i njihove kupljene karte
                foreach (var user in users)
                {
                    if (user.KupljeneKarte != null)
                    {
                        foreach (var kupljenaKarta in user.KupljeneKarte)
                        {
                            // Proveri da li je karta za ovaj događaj
                            if (kupljenaKarta.EventId == eventId)
                            {
                                // Pronađi odgovarajući tip ulaznice
                                var tipUlaznice = eventDoc.TipoviUlaznica?.FirstOrDefault(t => t.Tip == kupljenaKarta.TipKarte);
                                if (tipUlaznice != null)
                                {
                                    // Ako je bundle karta
                                    if (kupljenaKarta.TicketCategory == "bundle" && tipUlaznice.BundleKarta != null)
                                    {
                                        tipUlaznice.BundleKarta.BrKupljenihKarata++;
                                    }
                                    // Ako je daily karta
                                    else if (kupljenaKarta.TicketCategory == "daily" && tipUlaznice.DnevneKarte != null)
                                    {
                                        var dnevnaKarta = tipUlaznice.DnevneKarte.FirstOrDefault(dk => dk.Dan == kupljenaKarta.Dan);
                                        if (dnevnaKarta != null)
                                        {
                                            dnevnaKarta.BrKupljenihKarata++;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Ažuriraj događaj u bazi
                var updateFilter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var update = Builders<Event>.Update.Set(e => e.TipoviUlaznica, eventDoc.TipoviUlaznica);
                var result = await _eventsCollection.UpdateOneAsync(updateFilter, update);
                
                // Uvek vraćaj true ako je ažuriranje uspešno, čak i ako nema promena
                // ModifiedCount može biti 0 ako su vrednosti identične (nema promena)
                return result.IsAcknowledged;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri računanju kupljenih karata: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> ToggleTicketStatusAsync(string eventId, string ticketTypeId, string ticketSubType, int? dayIndex = null)
        {
            try
            {
                var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var eventDoc = await _eventsCollection.Find(filter).FirstOrDefaultAsync();
                
                if (eventDoc == null)
                    return false;

                var ticketType = eventDoc.TipoviUlaznica?.FirstOrDefault(t => t.Tip.ToString() == ticketTypeId);
                if (ticketType == null)
                    return false;

                // Toggle bundle karte
                if (ticketSubType == "bundle" && ticketType.BundleKarta != null)
                {
                    ticketType.BundleKarta.Aktivna = !ticketType.BundleKarta.Aktivna;
                }
                // Toggle dnevne karte
                else if (ticketSubType == "daily" && ticketType.DnevneKarte != null && dayIndex.HasValue)
                {
                    var dnevnaKarta = ticketType.DnevneKarte.FirstOrDefault(dk => dk.Dan == dayIndex.Value);
                    if (dnevnaKarta != null)
                    {
                        dnevnaKarta.Aktivna = !dnevnaKarta.Aktivna;
                    }
                }

                // Ažuriraj u bazi
                var update = Builders<Event>.Update.Set(e => e.TipoviUlaznica, eventDoc.TipoviUlaznica);
                var result = await _eventsCollection.UpdateOneAsync(filter, update);
                
                return result.ModifiedCount > 0;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri deaktivaciji karte: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> DeleteTicketAsync(string eventId, string ticketTypeId, string ticketSubType, int? dayIndex = null)
        {
            try
            {
                var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var eventDoc = await _eventsCollection.Find(filter).FirstOrDefaultAsync();
                
                if (eventDoc == null)
                    return false;

                var ticketType = eventDoc.TipoviUlaznica?.FirstOrDefault(t => t.Tip.ToString() == ticketTypeId);
                if (ticketType == null)
                    return false;

                // Brisanje bundle karte
                if (ticketSubType == "bundle" && ticketType.BundleKarta != null)
                {
                    // Proveri da li ima kupljenih karata
                    if (ticketType.BundleKarta.BrKupljenihKarata > 0)
                        return false; // Ne možeš obrisati ako ima kupljenih karata

                    ticketType.BundleKarta = null;
                }
                // Brisanje dnevne karte
                else if (ticketSubType == "daily" && ticketType.DnevneKarte != null && dayIndex.HasValue)
                {
                    if (dayIndex.HasValue)
                    {
                        // Pronađi kartu za specifični dan
                        var dnevnaKarta = ticketType.DnevneKarte.FirstOrDefault(dk => dk.Dan == dayIndex.Value);
                        if (dnevnaKarta != null)
                        {
                            // Proveri da li ima kupljenih karata
                            if (dnevnaKarta.BrKupljenihKarata > 0)
                                return false; // Ne možeš obrisati ako ima kupljenih karata

                            // Ukloni samo kartu za specifični dan
                            ticketType.DnevneKarte.Remove(dnevnaKarta);
                        }
                    }
                }

                // Ažuriraj u bazi
                var update = Builders<Event>.Update.Set(e => e.TipoviUlaznica, eventDoc.TipoviUlaznica);
                var result = await _eventsCollection.UpdateOneAsync(filter, update);
                
                return result.ModifiedCount > 0;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri brisanju karte: {ex.Message}");
                return false;
            }
        }
    }
}