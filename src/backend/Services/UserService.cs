using Eventura.API.Infrastructure;
using Eventura.API.DTOs;
using Eventura.API.Models;
using MongoDB.Driver;
using PhoneNumbers;
using System.Globalization;

namespace Eventura.API.Services
{
    public class UserService
    {
        private readonly IMongoCollection<User> _usersCollection;
        private readonly TransactionService _transactionService;
        private readonly GmailService _gmailService;
        private readonly IConfiguration _configuration;

        public UserService(IMongoDatabase database, TransactionService transactionService, GmailService gmailService, IConfiguration configuration)
        {
            _usersCollection = database.GetCollection<User>("Users");
            _transactionService = transactionService;
            _gmailService = gmailService;
            _configuration = configuration;
        }

        // -------------------- GET REFRESH TOKEN --------------------
        public async Task<string> GetRefreshToken(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user?.RefreshToken;
        }

        public async Task<bool> IsRefreshTokenExpired(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user == null || user.RefreshTokenExpiry < DateTime.UtcNow;
        }

        // Podaci koje sme da vidi drugi korisnik (bez balansa, karata i ličnih podataka)
        public static UserDto PublicView(UserDto user)
        {
            user.Balans = 0;
            user.KupljeneKarte = new();
            user.RezervisaniResursi = new();
            user.PreferencijeKorisnika = null;
            user.DatumRodjenja = string.Empty;
            return user;
        }

        // -------------------- UPDATE REFRESH TOKEN --------------------
        public async Task UpdateRefreshToken(string userId, string newRefreshToken, DateTime? expiry = null)
        {
            var update = Builders<User>.Update
                .Set(u => u.RefreshToken, newRefreshToken)
                .Set(u => u.RefreshTokenExpiry, expiry ?? DateTime.UtcNow.AddDays(7)); // default 7 dana

            await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
        }

        public async Task<List<UserDto>> GetAllAsync()
        {
            try
            {
                var users = await _usersCollection.Find(_ => true).ToListAsync();
                return users.Select(u => new UserDto
                {
                    Id = u.Id,
                    Ime = u.Ime,
                    Prezime = u.Prezime,
                    Email = u.Email,
                    Grad = u.Grad,
                    Pol = u.Pol,
                    Odobreno = u.Odobreno,
                    Role = u.Role,
                    Telefon = u.Telefon,
                    Slika = u.Slika,
                    DatumRodjenja = u.DatumRodjenja,
                    Balans = u.Balans,
                    KupljeneKarte = u.KupljeneKarte?.Where(t => t.Aktivna).Select(t => new TicketDto
                    {
                        Id = t.Id,
                        Tip = t.Tip,
                        QrKod = t.QrKod,
                        EventId = t.EventId,
                        OrganizatorId = t.OrganizatorId,
                        KupacId = t.KupacId.ToString(),
                        Cena = t.Cena,
                        DatumKupovine = t.DatumKupovine,
                        Aktivna = t.Aktivna,
                        TipKarte = t.TipKarte,
                        NazivEventa = t.NazivEventa,
                        DatumEventa = t.DatumEventa,
                        PromoKodovi = t.PromoKodovi,
                        // Dodaj nova polja za tip karte
                        TicketCategory = t.TicketCategory,
                        Dan = t.Dan,
                        Datum = t.Datum
                    }).ToList() ?? new List<TicketDto>(),
                    Drzava = u.Drzava,
                    PrijavljeniEventovi = u.PrijavljeniEventovi ?? new List<string>(),
                    Organizacija = u.Organizacija == null ? null : new UserDto.OrganizacijaInfo
                    {
                        PIB = u.Organizacija.PIB,
                        Naziv = u.Organizacija.Naziv,
                        Adresa = u.Organizacija.Adresa,
                        Opis = u.Organizacija.Opis,
                        Logo = u.Organizacija.Logo
                    },
                    KreiraniResursi = u.KreiraniResursi?.Where(r => r != null)
                        .Select(r => new ResourceDto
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
                            Dostupnost = r.Dostupnost
                        }).ToList() ?? new List<ResourceDto>(),
                    RezervisaniResursi = u.RezervisaniResursi?.Select(r => new UserDto.RezervisanResursDto
                    {
                        EventId = r.EventId,
                        ResursId = r.ResursId,
                        Kolicina = r.Kolicina,
                        Cena = r.Cena,
                        DatumRezervacije = r.DatumRezervacije
                    }).ToList() ?? new List<UserDto.RezervisanResursDto>(),
                    PreferencijeKorisnika = u.KorisnikovePreferencije == null ? null : new UserDto.PreferencijeKorisnikaDto
                    {
                        VrsteDogadjaja = u.KorisnikovePreferencije?.VrsteDogadjaja,
                        MestoDogadjaja = u.KorisnikovePreferencije?.MestoDogadjaja,
                        PosetaDogadjajima = u.KorisnikovePreferencije?.PosetaDogadjajima,
                        PartnerNaDogadjaju = u.KorisnikovePreferencije?.PartnerNaDogadjaju,
                        MaksimalnaCena = u.KorisnikovePreferencije?.MaksimalnaCena
                    },
                    CRM = u.CRM
                }).ToList();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri dohvatanju svih korisnika: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return new List<UserDto>();
            }
        }

        public async Task<UserDto?> GetByIdAsync(string id)
        {
            try
            {
                var user = await _usersCollection.Find(u => u.Id == id).FirstOrDefaultAsync();
                if (user == null) return null;

                return new UserDto
                {
                    Id = user.Id,
                    Ime = user.Ime,
                    Prezime = user.Prezime,
                    Email = user.Email,
                    Grad = user.Grad,
                    Pol = user.Pol,
                    Odobreno = user.Odobreno,
                    Role = user.Role,
                    Telefon = user.Telefon,
                    Slika = user.Slika,
                    DatumRodjenja = user.DatumRodjenja,
                    Balans = user.Balans,
                    KupljeneKarte = user.KupljeneKarte?.Where(t => t.Aktivna).Select(t => new TicketDto
                    {
                        Id = t.Id,
                        Tip = t.Tip,
                        QrKod = t.QrKod,
                        EventId = t.EventId,
                        OrganizatorId = t.OrganizatorId,
                        KupacId = t.KupacId.ToString(),
                        Cena = t.Cena,
                        DatumKupovine = t.DatumKupovine,
                        Aktivna = t.Aktivna,
                        TipKarte = t.TipKarte,
                        NazivEventa = t.NazivEventa,
                        DatumEventa = t.DatumEventa,
                        PromoKodovi = t.PromoKodovi,
                        // Dodaj nova polja za tip karte
                        TicketCategory = t.TicketCategory,
                        Dan = t.Dan,
                        Datum = t.Datum
                    }).ToList() ?? new List<TicketDto>(),
                    Drzava = user.Drzava,
                    PrijavljeniEventovi = user.PrijavljeniEventovi ?? new List<string>(),
                    Organizacija = user.Organizacija == null ? null : new UserDto.OrganizacijaInfo
                    {
                        PIB = user.Organizacija.PIB,
                        Naziv = user.Organizacija.Naziv,
                        Adresa = user.Organizacija.Adresa,
                        Opis = user.Organizacija.Opis,
                        Logo = user.Organizacija.Logo
                    },
                    KreiraniResursi = user.KreiraniResursi?
                        .Where(r => r != null)
                        .Select(r => new ResourceDto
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
                            Dostupnost = r.Dostupnost
                        }).ToList() ?? new List<ResourceDto>(),
                    RezervisaniResursi = user.RezervisaniResursi?.Select(r => new UserDto.RezervisanResursDto
                    {
                        EventId = r.EventId,
                        ResursId = r.ResursId,
                        Kolicina = r.Kolicina,
                        Cena = r.Cena,
                        DatumRezervacije = r.DatumRezervacije
                    }).ToList() ?? new List<UserDto.RezervisanResursDto>(),
                    PreferencijeKorisnika = user.KorisnikovePreferencije == null ? null : new UserDto.PreferencijeKorisnikaDto
                    {
                        VrsteDogadjaja = user.KorisnikovePreferencije?.VrsteDogadjaja,
                        MestoDogadjaja = user.KorisnikovePreferencije?.MestoDogadjaja,
                        PosetaDogadjajima = user.KorisnikovePreferencije?.PosetaDogadjajima,
                        PartnerNaDogadjaju = user.KorisnikovePreferencije?.PartnerNaDogadjaju,
                        MaksimalnaCena = user.KorisnikovePreferencije?.MaksimalnaCena
                    },
                    CRM = user.CRM
                };
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri dohvatanju korisnika {id}: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return null;
            }
        }


        // public async Task CreateAsync(UserDto newUserDto)
        // {
        //     var user = new User
        //     {
        //         Ime = newUserDto.Ime,
        //         Prezime = newUserDto.Prezime,
        //         Email = newUserDto.Email,
        //         Grad = newUserDto.Grad,
        //         Pol = newUserDto.Pol,
        //         Odobreno = newUserDto.Odobreno,
        //         Role = newUserDto.Role,
        //         Lozinka = "" 
        //     };

        //     await _usersCollection.InsertOneAsync(user);
        // } u slucaju da je potrebna post metoda za kreiranje korisnika, trenutno se kreiranje vrsi preko AuthRegister

    
        public async Task<bool> UpdateAsync(string id, UserDto updatedDto)
        {
            var existingUser = await _usersCollection.Find(u => u.Id == id).FirstOrDefaultAsync();
            if (existingUser == null)
                return false;

            
            existingUser.Ime = updatedDto.Ime ?? existingUser.Ime;
            existingUser.Prezime = updatedDto.Prezime ?? existingUser.Prezime;
            // Dodajem mapiranje preferencija
            if (updatedDto.PreferencijeKorisnika != null)
            {
                existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika
                {
                    VrsteDogadjaja = updatedDto.PreferencijeKorisnika.VrsteDogadjaja,
                    MestoDogadjaja = updatedDto.PreferencijeKorisnika.MestoDogadjaja,
                    PosetaDogadjajima = updatedDto.PreferencijeKorisnika.PosetaDogadjajima,
                    PartnerNaDogadjaju = updatedDto.PreferencijeKorisnika.PartnerNaDogadjaju,
                    MaksimalnaCena = updatedDto.PreferencijeKorisnika.MaksimalnaCena
                };
                
                // Postavi CRM na true kada se čuvaju preferencije
                existingUser.CRM = true;
                Console.WriteLine($"=== CRM set to true for user {id} in UpdateAsync ===");
            }
             

            await _usersCollection.ReplaceOneAsync(u => u.Id == id, existingUser);
            Console.WriteLine($"=== User updated successfully ===");
            Console.WriteLine($"User ID: {id}");
            Console.WriteLine($"Preferences saved: {existingUser.KorisnikovePreferencije != null}");
            if (existingUser.KorisnikovePreferencije != null)
            {
                Console.WriteLine($"VrsteDogadjaja count: {existingUser.KorisnikovePreferencije.VrsteDogadjaja?.Count ?? 0}");
                Console.WriteLine($"MestoDogadjaja count: {existingUser.KorisnikovePreferencije.MestoDogadjaja?.Count ?? 0}");
                if (existingUser.KorisnikovePreferencije.VrsteDogadjaja != null)
                {
                    Console.WriteLine($"VrsteDogadjaja: {string.Join(", ", existingUser.KorisnikovePreferencije.VrsteDogadjaja)}");
                }
            }
            return true;
        }

        public async Task<bool> PatchAsync(string id, Dictionary<string, object> updates)
        {
            var existingUser = await _usersCollection.Find(u => u.Id == id).FirstOrDefaultAsync();
            if (existingUser == null)
                return false;

            foreach (var kvp in updates)
            {
                switch (kvp.Key.ToLower())
                {
                    case "ime":
                        existingUser.Ime = kvp.Value?.ToString() ?? existingUser.Ime;
                        break;
                    case "prezime":
                        existingUser.Prezime = kvp.Value?.ToString() ?? existingUser.Prezime;
                        break;
                    case "grad":
                        existingUser.Grad = kvp.Value?.ToString() ?? existingUser.Grad;
                        break;
                    case "pol":
                        existingUser.Pol = kvp.Value?.ToString() ?? existingUser.Pol;
                        break;
                    case "telefon":
                        var noviBroj = kvp.Value?.ToString();
                        if (!string.IsNullOrEmpty(noviBroj) && ValidirajTelefon(noviBroj))
                            existingUser.Telefon = noviBroj;
                        // else: možeš logovati ili ignorisati nevalidan broj
                        break;
                    case "datumrodjenja":   
                        // Čuvaj datum kao string da se ne pomeri
                        existingUser.DatumRodjenja = kvp.Value?.ToString() ?? string.Empty;
                        break;
                
            
                    case "slika":
                        existingUser.Slika = kvp.Value?.ToString();
                        break;
                    case "drzava":
                        existingUser.Drzava = kvp.Value?.ToString() ?? existingUser.Drzava;
                        break;
                    // Pojedinačna polja organizacije
                    case "organizacija.naziv":
                        if (existingUser.Organizacija == null)
                            existingUser.Organizacija = new User.OrganizacijaInfo();
                        existingUser.Organizacija.Naziv = kvp.Value?.ToString();
                        break;
                    case "organizacija.pib":
                        if (existingUser.Organizacija == null)
                            existingUser.Organizacija = new User.OrganizacijaInfo();
                        existingUser.Organizacija.PIB = kvp.Value?.ToString();
                        break;
                    case "organizacija.adresa":
                        if (existingUser.Organizacija == null)
                            existingUser.Organizacija = new User.OrganizacijaInfo();
                        existingUser.Organizacija.Adresa = kvp.Value?.ToString();
                        break;
                    case "organizacija.opis":
                        if (existingUser.Organizacija == null)
                            existingUser.Organizacija = new User.OrganizacijaInfo();
                        existingUser.Organizacija.Opis = kvp.Value?.ToString();
                        break;
                    case "organizacija.logo":
                        if (existingUser.Organizacija == null)
                            existingUser.Organizacija = new User.OrganizacijaInfo();
                        existingUser.Organizacija.Logo = kvp.Value?.ToString();
                        break;
                    case "organizacija":
                        if (kvp.Value != null)
                            existingUser.Organizacija = System.Text.Json.JsonSerializer.Deserialize<Eventura.API.Models.User.OrganizacijaInfo>(kvp.Value.ToString());
                        break;
                    // Uklonjen case 'kreiraniresursi'
                    case "preferencijekorisnika":
                        if (kvp.Value != null)
                            existingUser.KorisnikovePreferencije = System.Text.Json.JsonSerializer.Deserialize<User.PreferencijeKorisnika>(kvp.Value.ToString());
                        break;
                    case "preferencijekorisnika.vrstedogadjaja":
                        if (existingUser.KorisnikovePreferencije == null)
                            existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika();
                        
                        Console.WriteLine($"=== Saving VrsteDogadjaja ===");
                        Console.WriteLine($"Value: {kvp.Value}");
                        Console.WriteLine($"Value type: {kvp.Value?.GetType()}");
                        
                        if (kvp.Value is System.Text.Json.JsonElement jsonElement1)
                        {
                            Console.WriteLine($"JsonElement ValueKind: {jsonElement1.ValueKind}");
                            if (jsonElement1.ValueKind == System.Text.Json.JsonValueKind.Array)
                            {
                                existingUser.KorisnikovePreferencije.VrsteDogadjaja = jsonElement1.EnumerateArray()
                                    .Select(item => item.GetString())
                                    .Where(item => item != null)
                                    .ToList();
                                Console.WriteLine($"Saved {existingUser.KorisnikovePreferencije.VrsteDogadjaja.Count} categories from array");
                                Console.WriteLine($"Categories: {string.Join(", ", existingUser.KorisnikovePreferencije.VrsteDogadjaja)}");
                            }
                            else
                            {
                                existingUser.KorisnikovePreferencije.VrsteDogadjaja = System.Text.Json.JsonSerializer.Deserialize<List<string>>(kvp.Value.ToString());
                                Console.WriteLine($"Saved {existingUser.KorisnikovePreferencije.VrsteDogadjaja.Count} categories from string");
                                Console.WriteLine($"Categories: {string.Join(", ", existingUser.KorisnikovePreferencije.VrsteDogadjaja)}");
                            }
                        }
                        else
                        {
                            existingUser.KorisnikovePreferencije.VrsteDogadjaja = System.Text.Json.JsonSerializer.Deserialize<List<string>>(kvp.Value.ToString());
                            Console.WriteLine($"Saved {existingUser.KorisnikovePreferencije.VrsteDogadjaja.Count} categories from else");
                            Console.WriteLine($"Categories: {string.Join(", ", existingUser.KorisnikovePreferencije.VrsteDogadjaja)}");
                        }
                        Console.WriteLine($"=== End Saving VrsteDogadjaja ===");
                        break;
                    case "preferencijekorisnika.mestodogadjaja":
                        if (existingUser.KorisnikovePreferencije == null)
                            existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika();
                        
                        if (kvp.Value is System.Text.Json.JsonElement jsonElement2)
                        {
                            if (jsonElement2.ValueKind == System.Text.Json.JsonValueKind.Array)
                            {
                                existingUser.KorisnikovePreferencije.MestoDogadjaja = jsonElement2.EnumerateArray()
                                    .Select(item => item.GetString())
                                    .Where(item => item != null)
                                    .ToList();
                            }
                            else
                            {
                                existingUser.KorisnikovePreferencije.MestoDogadjaja = System.Text.Json.JsonSerializer.Deserialize<List<string>>(kvp.Value.ToString());
                            }
                        }
                        else
                        {
                            existingUser.KorisnikovePreferencije.MestoDogadjaja = System.Text.Json.JsonSerializer.Deserialize<List<string>>(kvp.Value.ToString());
                        }
                        break;
                    case "preferencijekorisnika.posetadogadjajima":
                        if (existingUser.KorisnikovePreferencije == null)
                            existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika();
                        existingUser.KorisnikovePreferencije.PosetaDogadjajima = kvp.Value?.ToString();
                        break;
                    case "preferencijekorisnika.maksimalnacena":
                        if (existingUser.KorisnikovePreferencije == null)
                            existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika();
                        if (decimal.TryParse(kvp.Value?.ToString(), out var maxPrice))
                        {
                            existingUser.KorisnikovePreferencije.MaksimalnaCena = maxPrice;
                        }
                        break;
                    case "preferencijekorisnika.partnernadogadjaju":
                        if (existingUser.KorisnikovePreferencije == null)
                            existingUser.KorisnikovePreferencije = new User.PreferencijeKorisnika();
                        existingUser.KorisnikovePreferencije.PartnerNaDogadjaju = kvp.Value?.ToString();
                        break;
                    case "prijavljenieventovi":
                        if (kvp.Value != null)
                        {
                            var eventIds = System.Text.Json.JsonSerializer.Deserialize<List<string>>(kvp.Value.ToString());
                            existingUser.PrijavljeniEventovi = eventIds ?? new List<string>();
                        }
                        break;
                }
            }

            // Postavi CRM na true ako su se čuvale preferencije
            if (existingUser.KorisnikovePreferencije != null)
            {
                existingUser.CRM = true;
                Console.WriteLine($"=== CRM set to true for user {id} ===");
            }

            await _usersCollection.ReplaceOneAsync(u => u.Id == id, existingUser);
            return true;
        }

        public async Task DeleteAsync(string id) =>
            await _usersCollection.DeleteOneAsync(u => u.Id == id);

        public async Task<bool> DeleteUserAsync(string userId)
        {
            try
            {
                var result = await _usersCollection.DeleteOneAsync(u => u.Id == userId);
                return result.DeletedCount > 0;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

        public async Task<bool> PrijaviDobavljacaNaDogadjaj(string userId, string eventId, List<Resource>? selectedResources = null)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.Role != Enums.UserRole.DOBAVLJAC)
                return false;

            // Dodaj eventId u user.PrijavljeniEventovi (kao string)
            if (user.PrijavljeniEventovi == null)
                user.PrijavljeniEventovi = new List<string>();
            if (user.PrijavljeniEventovi.Contains(eventId))
                return false; // Već prijavljen
            user.PrijavljeniEventovi.Add(eventId);
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);

            // Dodaj userId u event.PrijavljeniDobavljaci i resurse u event.Resursi
            var db = _usersCollection.Database;
            var eventsCollection = db.GetCollection<Event>("Events");
            var ev = await eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev != null)
            {
                if (ev.PrijavljeniDobavljaci == null)
                    ev.PrijavljeniDobavljaci = new List<string>();
                if (!ev.PrijavljeniDobavljaci.Contains(userId))
                {
                    ev.PrijavljeniDobavljaci.Add(userId);
                }

                // Dodaj resurse dobavljača u event.Resursi
                if (ev.Resursi == null)
                    ev.Resursi = new List<Resource>();
                
                // Koristi selectedResources ako je prosleđen, inače koristi sve resurse korisnika
                var resursiZaDodavanje = selectedResources ?? user.KreiraniResursi;
                
                if (resursiZaDodavanje != null && resursiZaDodavanje.Count > 0)
                {
                    foreach (var resurs in resursiZaDodavanje)
                    {
                        // Proveri da li resurs već postoji u event.Resursi
                        var existingResurs = ev.Resursi.FirstOrDefault(r => r.Id == resurs.Id);
                        if (existingResurs == null)
                        {
                            // Dodaj resurs sa VlasnikId
                            var newResurs = new Resource
                            {
                                Id = resurs.Id,
                                Naziv = resurs.Naziv,
                                Opis = resurs.Opis,
                                Tip = resurs.Tip,
                                Kategorija = resurs.Kategorija,
                                Slika = resurs.Slika,
                                DatumOd = resurs.DatumOd,
                                DatumDo = resurs.DatumDo,
                                Dostupnost = resurs.Dostupnost,
                                VlasnikId = userId // Postavi VlasnikId na ID dobavljača
                            };
                            ev.Resursi.Add(newResurs);
                        }
                    }
                }
                
                await eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
            }

            return true;
        }

        public async Task<bool> PrijaviDobavljacaNaDan(string userId, string eventId, int danIndex, List<Resource>? selectedResources = null)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.Role != Enums.UserRole.DOBAVLJAC)
                return false;




            var db = _usersCollection.Database;
            var eventsCollection = db.GetCollection<Event>("Events");
            var ev = await eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev == null || ev.Dani == null || danIndex < 0 || danIndex >= ev.Dani.Count)
                return false;

            // Dodaj dobavljača u listu ako već nije tu (dozvoli više resursa na isti dan)
            if (ev.Dani[danIndex].PrijavljeniDobavljaci == null)
                ev.Dani[danIndex].PrijavljeniDobavljaci = new List<string>();
            if (!ev.Dani[danIndex].PrijavljeniDobavljaci.Contains(userId))
            {
                ev.Dani[danIndex].PrijavljeniDobavljaci.Add(userId);
            }
            
            // Dodaj resurse dobavljača u event.Resursi ako već nisu dodati
            if (ev.Resursi == null)
                ev.Resursi = new List<Resource>();
            
            // Dodaj registraciju resursa u PrijavljeniResursi za taj dan
            if (ev.Dani[danIndex].PrijavljeniResursi == null)
                ev.Dani[danIndex].PrijavljeniResursi = new List<Event.ResourceRegistration>();
            
            // Koristi selectedResources ako je prosleđen, inače koristi sve resurse korisnika
            var resursiZaDodavanje = selectedResources ?? user.KreiraniResursi;
            
            if (resursiZaDodavanje != null && resursiZaDodavanje.Count > 0)
            {
                foreach (var resurs in resursiZaDodavanje)
                {
                    // Proveri da li resurs već postoji u event.Resursi
                    var existingResurs = ev.Resursi.FirstOrDefault(r => r.Id == resurs.Id);
                    if (existingResurs == null)
                    {
                        // Dodaj resurs sa VlasnikId
                        var newResurs = new Resource
                        {
                            Id = resurs.Id,
                            Naziv = resurs.Naziv,
                            Opis = resurs.Opis,
                            Tip = resurs.Tip,
                            Kategorija = resurs.Kategorija,
                            Slika = resurs.Slika,
                            DatumOd = resurs.DatumOd,
                            DatumDo = resurs.DatumDo,
                            Dostupnost = resurs.Dostupnost,
                            VlasnikId = userId // Postavi VlasnikId na ID dobavljača
                        };
                        ev.Resursi.Add(newResurs);
                    }
                    
                    // Dodaj registraciju resursa u PrijavljeniResursi za taj dan
                    var existingRegistration = ev.Dani[danIndex].PrijavljeniResursi.FirstOrDefault(r => 
                        r.ResourceId == resurs.Id && r.SupplierId == userId);
                    if (existingRegistration == null)
                    {
                        ev.Dani[danIndex].PrijavljeniResursi.Add(new Event.ResourceRegistration
                        {
                            ResourceId = resurs.Id,
                            SupplierId = userId
                        });
                    }
                }
            }
            
            await eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);

            // (Opcionalno) Dodaj eventId u user.PrijavljeniEventovi ako nije već tu
            if (user.PrijavljeniEventovi == null)
                user.PrijavljeniEventovi = new List<string>();
            if (!user.PrijavljeniEventovi.Contains(eventId))
            {
                user.PrijavljeniEventovi.Add(eventId);
                await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            }

            return true;
        }

        public async Task<List<string>> GetResourceTypesForUserAsync(string userId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.KreiraniResursi == null)
                return new List<string>();
            return user.KreiraniResursi
                .Where(r => r != null && !string.IsNullOrEmpty(r.Tip))
                .Select(r => r.Tip)
                .Distinct()
                .ToList();
        }

        public async Task<bool> OtkaziPrijavuNaDogadjaj(string userId, string eventId)
        {
            
            // Ukloni eventId iz PrijavljeniEventovi kod korisnika (dobavljača)
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user != null && user.PrijavljeniEventovi != null)
            {
                user.PrijavljeniEventovi.Remove(eventId);
                await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            }

            var db = _usersCollection.Database;
            var eventsCollection = db.GetCollection<Event>("Events");
            var ev = await eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev != null)
            {
                
                // Ukloni userId iz PrijavljeniDobavljaci (za ceo event)
                if (ev.PrijavljeniDobavljaci != null)
                {
                    ev.PrijavljeniDobavljaci.Remove(userId);
                }
                
                // Ukloni userId iz svakog dana i čisti PrijavljeniResursi
                if (ev.Dani != null)
                {
                    foreach (var dan in ev.Dani)
                    {
                        if (dan.PrijavljeniDobavljaci != null)
                        {
                            dan.PrijavljeniDobavljaci.Remove(userId);
                        }
                        if (dan.PrijavljeniResursi != null)
                        {
                            var preCount = dan.PrijavljeniResursi.Count;
                            dan.PrijavljeniResursi = dan.PrijavljeniResursi
                                .Where(r => r.SupplierId != userId)
                                .ToList();
                            var postCount = dan.PrijavljeniResursi.Count;
                        }
                    }
                }
                
                // Ukloni resurse dobavljača iz event.Resursi
                if (ev.Resursi != null && user != null && user.KreiraniResursi != null)
                {
                    var resursiZaUklanjanje = user.KreiraniResursi.Select(r => r.Id).ToList();
                    var preCount = ev.Resursi.Count;
                    ev.Resursi = ev.Resursi.Where(r => !resursiZaUklanjanje.Contains(r.Id)).ToList();
                    var postCount = ev.Resursi.Count;
                }
                await eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);
            }
            return true;
        }

        public async Task<bool> OtkaziPrijavuNaDan(string userId, string eventId, int danIndex)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.Role != Enums.UserRole.DOBAVLJAC)
                return false;

            var db = _usersCollection.Database;
            var eventsCollection = db.GetCollection<Event>("Events");
            var ev = await eventsCollection.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev == null || ev.Dani == null || danIndex < 0 || danIndex >= ev.Dani.Count)
                return false;

            // Ukloni userId iz PrijavljeniDobavljaci za taj dan
            if (ev.Dani[danIndex].PrijavljeniDobavljaci != null && ev.Dani[danIndex].PrijavljeniDobavljaci.Contains(userId))
            {
                ev.Dani[danIndex].PrijavljeniDobavljaci.Remove(userId);
            }
            
            var otkazaniResursi = ev.Dani[danIndex].PrijavljeniResursi?
                .Where(r => r.SupplierId == userId).Select(r => r.ResourceId).ToHashSet() ?? new HashSet<string>();

            // Ukloni registracije resursa za taj dan
            if (ev.Dani[danIndex].PrijavljeniResursi != null)
            {
                ev.Dani[danIndex].PrijavljeniResursi = ev.Dani[danIndex].PrijavljeniResursi
                    .Where(r => r.SupplierId != userId)
                    .ToList();
            }

            ev.Resursi?.RemoveAll(r => r.VlasnikId == userId && otkazaniResursi.Contains(r.Id) &&
                !ev.Dani.Any(d => d.PrijavljeniResursi?.Any(p => p.ResourceId == r.Id) == true));

            // Ako korisnik više nije prijavljen ni na jedan dan, ukloni i prijavu na ceo događaj
            bool josPrijava = ev.Dani.Any(d => d.PrijavljeniDobavljaci != null && d.PrijavljeniDobavljaci.Contains(userId));
            if (!josPrijava)
                ev.PrijavljeniDobavljaci?.Remove(userId);

            await eventsCollection.ReplaceOneAsync(e => e.Id == eventId, ev);

            if (!josPrijava && user.PrijavljeniEventovi != null && user.PrijavljeniEventovi.Contains(eventId))
            {
                user.PrijavljeniEventovi.Remove(eventId);
                await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            }

            return true;
        }

        public async Task<bool> RemoveResourceFromUserAsync(string userId, string resourceId)
        {
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.KreiraniResursi == null)
                return false;
            int pre = user.KreiraniResursi.Count;
            user.KreiraniResursi = user.KreiraniResursi.Where(r => r != null && r.Id != resourceId).ToList();
            if (user.KreiraniResursi.Count == pre)
                return false; // nije bilo promene
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            return true;
        }

        public bool ValidirajTelefon(string broj, string drzava = "RS")
        {
            var phoneUtil = PhoneNumberUtil.GetInstance();
            try
            {
                var phoneNumber = phoneUtil.Parse(broj, drzava); // "RS" za Srbiju, "US" za SAD, itd.
                return phoneUtil.IsValidNumber(phoneNumber);
            }
            catch (NumberParseException)
            {
                return false;
            }
        }

        public async Task<bool> AddBalanceAsync(string userId, decimal amount, string? description = null)
        {
            if (amount <= 0) return false;
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null) return false;
            user.Balans += amount;
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            await _transactionService.CreateAsync(new DTOs.TransactionDto
            {
                UserId = userId,
                Amount = amount,
                Currency = "RSD",
                Status = "SUCCESS",
                PaymentType = "BALANCE_TOPUP",
                CreatedAt = DateTime.UtcNow,
                Description = description ?? "Dopuna balansa"
            });
            return true;
        }

        public async Task<bool> PayWithBalanceAsync(string userId, decimal amount, string? description = null)
        {
            if (amount < 0) return false;
            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null || user.Balans < amount) return false;
            user.Balans -= amount;
            await _usersCollection.ReplaceOneAsync(u => u.Id == userId, user);
            await _transactionService.CreateAsync(new DTOs.TransactionDto
            {
                UserId = userId,
                Amount = -amount,
                Currency = "RSD",
                Status = "SUCCESS",
                PaymentType = "BALANCE_PAYMENT",
                CreatedAt = DateTime.UtcNow,
                Description = description ?? "Plaćanje sa balansa"
            });
            return true;
        }

        public async Task<List<DTOs.TransactionDto>> GetTransactionsForUserAsync(string userId)
        {
            var all = await _transactionService.GetAllAsync();
            return all.Where(t => t.UserId == userId).OrderByDescending(t => t.CreatedAt).ToList();
        }

        

        public async Task<List<UserDto>> GetActiveSuppliersAsync()
        {
            // Dohvati sve korisnike koji imaju makar jedan resurs
            var filter = Builders<User>.Filter.ElemMatch(u => u.KreiraniResursi, r => r != null);

            var users = await _usersCollection.Find(filter).ToListAsync();
            
            return users.Select(u => new UserDto
            {
                Id = u.Id,
                Ime = u.Ime,
                Prezime = u.Prezime,
                Email = u.Email,
                Grad = u.Grad,
                Pol = u.Pol,
                Odobreno = u.Odobreno,
                Role = u.Role,
                Telefon = u.Telefon,
                Slika = u.Slika,
                DatumRodjenja = u.DatumRodjenja,
                Balans = u.Balans,
                KupljeneKarte = u.KupljeneKarte?.Where(t => t.Aktivna).Select(t => new TicketDto
                {
                    Id = t.Id,
                    Tip = t.Tip,
                    QrKod = t.QrKod,
                    EventId = t.EventId,
                    OrganizatorId = t.OrganizatorId,
                    KupacId = t.KupacId.ToString(),
                    Cena = t.Cena,
                    DatumKupovine = t.DatumKupovine,
                    Aktivna = t.Aktivna,
                    TipKarte = t.TipKarte,
                    NazivEventa = t.NazivEventa,
                    DatumEventa = t.DatumEventa,
                    PromoKodovi = t.PromoKodovi,
                    // Dodaj nova polja za tip karte
                    TicketCategory = t.TicketCategory,
                    Dan = t.Dan,
                    Datum = t.Datum
                }).ToList() ?? new List<TicketDto>(),
                Drzava = u.Drzava,
                PrijavljeniEventovi = u.PrijavljeniEventovi ?? new List<string>(),
                Organizacija = u.Organizacija == null ? null : new UserDto.OrganizacijaInfo
                {
                    PIB = u.Organizacija.PIB,
                    Naziv = u.Organizacija.Naziv,
                    Adresa = u.Organizacija.Adresa,
                    Opis = u.Organizacija.Opis,
                    Logo = u.Organizacija.Logo
                },
                KreiraniResursi = u.KreiraniResursi?.Where(r => r != null)
                    .Select(r => new ResourceDto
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
                        Dostupnost = r.Dostupnost
                    }).ToList() ?? new List<ResourceDto>()
            }).ToList();
        }

        public async Task<List<UserDto>> GetActiveSuppliersForEventAsync(string eventId)
        {
            // Dohvati sve korisnike koji imaju makar jedan resurs i nisu već prijavljeni na ovaj događaj
            var filter = Builders<User>.Filter.ElemMatch(u => u.KreiraniResursi, r => r != null);

            var users = await _usersCollection.Find(filter).ToListAsync();
            
            return users.Select(u => new UserDto
            {
                Id = u.Id,
                Ime = u.Ime,
                Prezime = u.Prezime,
                Email = u.Email,
                Grad = u.Grad,
                Pol = u.Pol,
                Odobreno = u.Odobreno,
                Role = u.Role,
                Telefon = u.Telefon,
                Slika = u.Slika,
                DatumRodjenja = u.DatumRodjenja,
                Balans = u.Balans,
                KupljeneKarte = u.KupljeneKarte?.Where(t => t.Aktivna).Select(t => new TicketDto
                {
                    Id = t.Id,
                    Tip = t.Tip,
                    QrKod = t.QrKod,
                    EventId = t.EventId,
                    OrganizatorId = t.OrganizatorId,
                    KupacId = t.KupacId.ToString(),
                    Cena = t.Cena,
                    DatumKupovine = t.DatumKupovine,
                    Aktivna = t.Aktivna,
                    TipKarte = t.TipKarte,
                    NazivEventa = t.NazivEventa,
                    DatumEventa = t.DatumEventa,
                    PromoKodovi = t.PromoKodovi,
                    // Dodaj nova polja za tip karte
                    TicketCategory = t.TicketCategory,
                    Dan = t.Dan,
                    Datum = t.Datum
                }).ToList() ?? new List<TicketDto>(),
                Drzava = u.Drzava,
                PrijavljeniEventovi = u.PrijavljeniEventovi ?? new List<string>(),
                Organizacija = u.Organizacija == null ? null : new UserDto.OrganizacijaInfo
                {
                    PIB = u.Organizacija.PIB,
                    Naziv = u.Organizacija.Naziv,
                    Adresa = u.Organizacija.Adresa,
                    Opis = u.Organizacija.Opis,
                    Logo = u.Organizacija.Logo
                },
                KreiraniResursi = u.KreiraniResursi?.Where(r => r != null)
                    .Select(r => new ResourceDto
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
                        Dostupnost = r.Dostupnost
                    }).ToList() ?? new List<ResourceDto>()
            }).ToList();
        }

        public async Task<bool> RemoveEventFromSupplierAsync(string supplierId, string eventId)
        {
            try
            {
                var filter = Builders<User>.Filter.Eq(u => u.Id, supplierId);
                var update = Builders<User>.Update.Pull(u => u.PrijavljeniEventovi, eventId);

                var result = await _usersCollection.UpdateOneAsync(filter, update);
                return result.MatchedCount > 0;
            }
            catch (Exception ex)
            {
                return false;
            }
        }


        // -------------------- PROMENA EMAIL-A: ZAHTEV --------------------
        public async Task<bool> RequestEmailChangeAsync(string userId, string newEmail)
        {
            Console.WriteLine($"=== RequestEmailChangeAsync called for user {userId} with new email {newEmail} ===");
            
            if (string.IsNullOrWhiteSpace(newEmail) || !newEmail.Contains("@")) 
            {
                Console.WriteLine("Invalid email format");
                return false;
            }

            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null) 
            {
                Console.WriteLine("User not found");
                return false;
            }

            // Ne dozvoli promenu na isti email ili na email koji već neko koristi
            if (string.Equals(user.Email, newEmail, StringComparison.OrdinalIgnoreCase)) 
            {
                Console.WriteLine("New email is same as current email");
                return false;
            }
            var emailInUse = await _usersCollection.Find(u => u.Email == newEmail).AnyAsync();
            if (emailInUse) 
            {
                Console.WriteLine("New email is already in use by another user");
                return false;
            }

            // Generiši token i sačuvaj pending
            var token = Guid.NewGuid().ToString();
            var expires = DateTime.UtcNow.AddHours(24);
            
            Console.WriteLine($"Token expires: {expires}");

            var update = Builders<User>.Update
                .Set(u => u.PendingNewEmail, newEmail)
                .Set(u => u.EmailChangeToken, token)
                .Set(u => u.EmailChangeTokenExpires, expires);

            var result = await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
            Console.WriteLine($"Update result: {result.ModifiedCount} documents modified");
            if (result.ModifiedCount == 0) 
            {
                Console.WriteLine("Failed to update user with token");
                return false;
            }

            // Pošalji potvrdu na TRENUTNI email korisnika (bezbednosna potvrda)
            try
            {
                var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                // Ukloni dupli http:// ako postoji
                if (baseUrl.StartsWith("http://http://"))
                {
                    baseUrl = baseUrl.Replace("http://http://", "http://");
                }
                else if (baseUrl.StartsWith("https://https://"))
                {
                    baseUrl = baseUrl.Replace("https://https://", "https://");
                }
                
                var fullName = ($"{user.Ime} {user.Prezime}").Trim();
                Console.WriteLine($"Sending email to: {user.Email}");
                await _gmailService.SendEmailChangeConfirmationAsync(user.Email, fullName, token, baseUrl);
                Console.WriteLine("Email sent successfully");
                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Email sending failed: {ex.Message}");
                // Ako slanje mejla padne, vrati false i ne tvrdi da je poslato
                return false;
            }
        }

        // -------------------- PROMENA EMAIL-A: POTVRDA --------------------
        public async Task<bool> ConfirmEmailChangeAsync(string token)
        {
            
            if (string.IsNullOrWhiteSpace(token)) 
            {
                Console.WriteLine("Token is null or empty");
                return false;
            }

            var user = await _usersCollection
                .Find(u => u.EmailChangeToken == token)
                .FirstOrDefaultAsync();
                
            Console.WriteLine($"User found: {user != null}");
            if (user == null) 
            {
                Console.WriteLine("No user found with this token - token may have been already used");
                return false;
            }
            
            Console.WriteLine($"Token expires: {user.EmailChangeTokenExpires}");
            Console.WriteLine($"Current time: {DateTime.UtcNow}");
            Console.WriteLine($"Token expired: {user.EmailChangeTokenExpires < DateTime.UtcNow}");
            
            if (user.EmailChangeTokenExpires == null || user.EmailChangeTokenExpires < DateTime.UtcNow) 
            {
                Console.WriteLine("Token is expired");
                return false;
            }
            
            Console.WriteLine($"Pending new email: {user.PendingNewEmail}");
            if (string.IsNullOrWhiteSpace(user.PendingNewEmail)) 
            {
                Console.WriteLine("No pending new email");
                return false;
            }

            // Proveri da li je email u međuvremenu zauzet (isključujući trenutnog korisnika)
            var emailInUse = await _usersCollection.Find(u => u.Email == user.PendingNewEmail && u.Id != user.Id).AnyAsync();
            Console.WriteLine($"Email in use by another user: {emailInUse}");
            if (emailInUse) 
            {
                Console.WriteLine("New email is already in use by another user");
                return false;
            }

            // Ažuriraj email i očisti pending polja
            var update = Builders<User>.Update
                .Set(u => u.Email, user.PendingNewEmail)
                .Unset(u => u.PendingNewEmail)
                .Unset(u => u.EmailChangeToken)
                .Unset(u => u.EmailChangeTokenExpires);

            var result = await _usersCollection.UpdateOneAsync(u => u.Id == user.Id, update);
            Console.WriteLine($"Update result: {result.ModifiedCount} documents modified");
            
            if (result.ModifiedCount > 0)
            {
                Console.WriteLine("Email change successful, sending notification...");
                
                // Pošalji notifikaciju na staru email adresu
                try
                {
                    var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                    // Ukloni dupli http:// ako postoji
                    if (baseUrl.StartsWith("http://http://"))
                    {
                        baseUrl = baseUrl.Replace("http://http://", "http://");
                    }
                    else if (baseUrl.StartsWith("https://https://"))
                    {
                        baseUrl = baseUrl.Replace("https://https://", "https://");
                    }
                    
                    var revertToken = Guid.NewGuid().ToString();
                    var revertUrl = $"{baseUrl}/revert-email?token={revertToken}&oldEmail={user.Email}&userId={user.Id}";
                    
                    // Sačuvaj token za revert
                    var revertUpdate = Builders<User>.Update
                        .Set(u => u.EmailRevertToken, revertToken)
                        .Set(u => u.EmailRevertTokenExpires, DateTime.UtcNow.AddHours(24));
                    await _usersCollection.UpdateOneAsync(u => u.Id == user.Id, revertUpdate);
                    
                    var fullName = ($"{user.Ime} {user.Prezime}").Trim();
                    await _gmailService.SendEmailChangeNotificationAsync(user.Email, fullName, user.PendingNewEmail, revertUrl);
                    Console.WriteLine("Notification email sent to old email address");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Failed to send notification email: {ex.Message}");
                    // Email promena je uspešna, samo notifikacija nije poslata
                }
                
                return true;
            }
            else
            {
                Console.WriteLine("Email change failed - no documents were modified");
            }
            
            return false;
        }

        // -------------------- DIREKTNA PROMENA EMAIL-A (bez tokena) --------------------
        public async Task<bool> ChangeEmailDirectlyAsync(string userId, string newEmail)
        {
            if (string.IsNullOrWhiteSpace(newEmail) || !newEmail.Contains("@")) return false;

            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null) return false;

            // Ne dozvoli promenu na isti email
            if (string.Equals(user.Email, newEmail, StringComparison.OrdinalIgnoreCase)) return false;
            
            // Proveri da li email već koristi neko drugi
            var emailInUse = await _usersCollection.Find(u => u.Email == newEmail).AnyAsync();
            if (emailInUse) return false;

            // Sačuvaj stari email pre promene
            var oldEmail = user.Email;

            // Direktno promeni email
            var update = Builders<User>.Update.Set(u => u.Email, newEmail);
            var result = await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
            
            if (result.ModifiedCount > 0)
            {
                // Pošalji notifikaciju na stari email
                try
                {
                    var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                    var revertToken = Guid.NewGuid().ToString();
                    var revertUrl = $"{baseUrl}/revert-email?token={revertToken}&oldEmail={oldEmail}&userId={userId}";
                    
                    // Sačuvaj token za revert
                    var revertUpdate = Builders<User>.Update
                        .Set(u => u.EmailRevertToken, revertToken)
                        .Set(u => u.EmailRevertTokenExpires, DateTime.UtcNow.AddHours(24));
                    await _usersCollection.UpdateOneAsync(u => u.Id == userId, revertUpdate);
                    
                    var fullName = ($"{user.Ime} {user.Prezime}").Trim();
                    await _gmailService.SendEmailChangeNotificationAsync(oldEmail, fullName, newEmail, revertUrl);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Failed to send notification email: {ex.Message}");
                    // Email promena je uspešna, samo notifikacija nije poslata
                }
                
                return true;
            }
            
            return false;
        }

        // -------------------- REVERT EMAIL-A (vraćanje na stari) --------------------
        public async Task<bool> RevertEmailAsync(string token, string oldEmail, string userId)
        {
            if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(oldEmail) || !MongoDB.Bson.ObjectId.TryParse(userId, out _)) 
                return false;
            if (await _usersCollection.Find(u => u.Email == oldEmail && u.Id != userId).AnyAsync())
                return false;

            var user = await _usersCollection.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null) return false;

            // Proveri token
            if (user.EmailRevertToken != token) return false;
            if (user.EmailRevertTokenExpires == null || user.EmailRevertTokenExpires < DateTime.UtcNow) return false;

            // Vrati na stari email
            var update = Builders<User>.Update
                .Set(u => u.Email, oldEmail)
                .Unset(u => u.EmailRevertToken)
                .Unset(u => u.EmailRevertTokenExpires);
            
            var result = await _usersCollection.UpdateOneAsync(u => u.Id == userId, update);
            return result.ModifiedCount > 0;
        }
    }
}
