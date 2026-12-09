using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Driver;

namespace Eventura.API.Services
{
    public class ResourceService
    {
        private readonly IMongoCollection<Resource> _resourcesCollection;

        public ResourceService(IMongoDatabase database)
        {
            _resourcesCollection = database.GetCollection<Resource>("Resources");
        }

        public async Task<List<ResourceDto>> GetAllAsync()
        {
            var resources = await _resourcesCollection.Find(_ => true).ToListAsync();
            return resources.Select(r => new ResourceDto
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
            }).ToList();
        }

        public async Task<ResourceDto?> GetByIdAsync(string id)
        {
            var resource = await _resourcesCollection.Find(r => r.Id == id).FirstOrDefaultAsync();
            if (resource == null) return null;

            return new ResourceDto
            {
                Id = resource.Id,
                Naziv = resource.Naziv,
                Opis = resource.Opis,
                Tip = resource.Tip,
                VlasnikId = resource.VlasnikId,
                Slika = resource.Slika,
                Kategorija = resource.Kategorija,
                DatumOd = resource.DatumOd,
                DatumDo = resource.DatumDo,
                Dostupnost = resource.Dostupnost
            };
        }

        public async Task CreateAsync(ResourceDto newResource)
        {
            var resource = new Resource
            {
                Id = newResource.Id,
                Naziv = newResource.Naziv,
                VlasnikId = newResource.VlasnikId,
                DatumOd = newResource.DatumOd,
                DatumDo = newResource.DatumDo,
                Dostupnost = newResource.Dostupnost
            };

            await _resourcesCollection.InsertOneAsync(resource);
        }

        public async Task<ResourceDto> CreateAndReturnAsync(ResourceDto newResource)
        {
            var resource = new Resource
            {
                Naziv = newResource.Naziv,
                Opis = newResource.Opis,
                Tip = newResource.Tip,
                VlasnikId = newResource.VlasnikId,
                Slika = newResource.Slika,
                Kategorija = newResource.Kategorija,
                DatumOd = newResource.DatumOd,
                DatumDo = newResource.DatumDo,
                Dostupnost = newResource.Dostupnost
            };
            await _resourcesCollection.InsertOneAsync(resource);

            // Dodavanje resursa u korisnikovu listu kreiranih resursa
            var db = _resourcesCollection.Database;
            var usersCollection = db.GetCollection<User>("Users");
            var user = await usersCollection.Find(u => u.Id == resource.VlasnikId).FirstOrDefaultAsync();
            if (user != null)
            {
                if (user.KreiraniResursi == null)
                    user.KreiraniResursi = new List<Resource>();
                user.KreiraniResursi.Add(new Resource {
                    Id = resource.Id,
                    Naziv = resource.Naziv,
                    Opis = resource.Opis,
                    Tip = resource.Tip,
                    VlasnikId = resource.VlasnikId,
                    Slika = resource.Slika,
                    Kategorija = resource.Kategorija,
                    DatumOd = resource.DatumOd,
                    DatumDo = resource.DatumDo,
                    Dostupnost = resource.Dostupnost
                });
                await usersCollection.ReplaceOneAsync(u => u.Id == user.Id, user);
            }

            return new ResourceDto
            {
                Id = resource.Id,
                Naziv = resource.Naziv,
                Opis = resource.Opis,
                Tip = resource.Tip,
                VlasnikId = resource.VlasnikId,
                Slika = resource.Slika,
                Kategorija = resource.Kategorija,
                DatumOd = resource.DatumOd,
                DatumDo = resource.DatumDo,
                Dostupnost = resource.Dostupnost
            };
        }

        public async Task<bool> UpdateAsync(string id, ResourceDto updatedResource)
        {
            var resource = new Resource
            {
                Id = id,
                Naziv = updatedResource.Naziv,
                Opis = updatedResource.Opis,
                Tip = updatedResource.Tip,
                VlasnikId = updatedResource.VlasnikId,
                Slika = updatedResource.Slika,
                Kategorija = updatedResource.Kategorija,
                DatumOd = updatedResource.DatumOd,
                DatumDo = updatedResource.DatumDo,
                Dostupnost = updatedResource.Dostupnost
            };

            // DTO nema podatke o rezervaciji (cena, količina), pa ih zadrži iz baze
            var current = await _resourcesCollection.Find(r => r.Id == id).FirstOrDefaultAsync();
            resource.Rezervacija = current?.Rezervacija;

            var result = await _resourcesCollection.ReplaceOneAsync(r => r.Id == id, resource);

            // Takođe ažuriraj resurs u KreiraniResursi korisnika
            var db = _resourcesCollection.Database;
            var usersCollection = db.GetCollection<User>("Users");
            var user = await usersCollection.Find(u => u.Id == resource.VlasnikId).FirstOrDefaultAsync();
            if (user != null && user.KreiraniResursi != null)
            {
                var idx = user.KreiraniResursi.FindIndex(r => r.Id == id);
                if (idx != -1)
                {
                    user.KreiraniResursi[idx] = resource;
                    await usersCollection.ReplaceOneAsync(u => u.Id == user.Id, user);
                }
            }

            return result.MatchedCount > 0;
        }

        public async Task<bool> PatchAsync(string id, Dictionary<string, object> updates)
        {
            var filter = Builders<Resource>.Filter.Eq(r => r.Id, id);
            var updateBuilder = Builders<Resource>.Update;

            var updateDefinitions = new List<UpdateDefinition<Resource>>();

            foreach (var update in updates)
            {
                switch (update.Key.ToLower())
                {
                    case "dostupnost":
                        if (bool.TryParse(update.Value?.ToString(), out bool dostupnost))
                            updateDefinitions.Add(updateBuilder.Set(r => r.Dostupnost, dostupnost));
                        break;
                    case "datumod":
                        if (DateTime.TryParse(update.Value?.ToString(), out DateTime datumOd))
                            updateDefinitions.Add(updateBuilder.Set(r => r.DatumOd, datumOd));
                        break;
                    case "datumdo":
                        if (DateTime.TryParse(update.Value?.ToString(), out DateTime datumDo))
                            updateDefinitions.Add(updateBuilder.Set(r => r.DatumDo, datumDo));
                        break;
                    case "naziv":
                        updateDefinitions.Add(updateBuilder.Set(r => r.Naziv, update.Value?.ToString()));
                        break;
                    case "opis":
                        updateDefinitions.Add(updateBuilder.Set(r => r.Opis, update.Value?.ToString()));
                        break;
                    case "tip":
                        updateDefinitions.Add(updateBuilder.Set(r => r.Tip, update.Value?.ToString()));
                        break;
                    case "vlasnikid":
                        updateDefinitions.Add(updateBuilder.Set(r => r.VlasnikId, update.Value?.ToString()));
                        break;
                    case "slika":
                        updateDefinitions.Add(updateBuilder.Set(r => r.Slika, update.Value?.ToString()));
                        break;
                    case "kategorija":
                        updateDefinitions.Add(updateBuilder.Set(r => r.Kategorija, update.Value?.ToString()));
                        break;
                }
            }

            if (updateDefinitions.Count == 0)
                return false;

            var combinedUpdate = updateBuilder.Combine(updateDefinitions);
            var result = await _resourcesCollection.UpdateOneAsync(filter, combinedUpdate);

            // Takođe ažuriraj resurs u KreiraniResursi korisnika ako je potrebno
            if (result.ModifiedCount > 0)
            {
                var db = _resourcesCollection.Database;
                var usersCollection = db.GetCollection<User>("Users");
                var resource = await _resourcesCollection.Find(r => r.Id == id).FirstOrDefaultAsync();
                if (resource != null)
                {
                    var user = await usersCollection.Find(u => u.Id == resource.VlasnikId).FirstOrDefaultAsync();
                    if (user != null && user.KreiraniResursi != null)
                    {
                        var idx = user.KreiraniResursi.FindIndex(r => r.Id == id);
                        if (idx != -1)
                        {
                            // Ažuriraj samo polja koja su se promenila
                            foreach (var update in updates)
                            {
                                switch (update.Key.ToLower())
                                {
                                    case "dostupnost":
                                        if (bool.TryParse(update.Value?.ToString(), out bool dostupnost))
                                            user.KreiraniResursi[idx].Dostupnost = dostupnost;
                                        break;
                                    case "datumod":
                                        if (DateTime.TryParse(update.Value?.ToString(), out DateTime datumOd))
                                            user.KreiraniResursi[idx].DatumOd = datumOd;
                                        break;
                                    case "datumdo":
                                        if (DateTime.TryParse(update.Value?.ToString(), out DateTime datumDo))
                                            user.KreiraniResursi[idx].DatumDo = datumDo;
                                        break;
                                }
                            }
                            await usersCollection.ReplaceOneAsync(u => u.Id == user.Id, user);
                        }
                    }
                }
            }

            return result.ModifiedCount > 0;
        }
        public async Task<bool> DeleteAsync(string id)
        {
            // Prvo dohvati resurs da bih znao VlasnikId
            var resource = await _resourcesCollection.Find(r => r.Id == id).FirstOrDefaultAsync();
            if (resource == null)
                return false;
                
            var userId = resource.VlasnikId;
            
            // Obriši resurs iz Resources kolekcije
            var result = await _resourcesCollection.DeleteOneAsync(r => r.Id == id);
            if (result.DeletedCount > 0)
            {
                var db = _resourcesCollection.Database;
                var usersCollection = db.GetCollection<User>("Users");
                var eventsCollection = db.GetCollection<Event>("Events");
                
                // 1. Ukloni resurs iz KreiraniResursi svih korisnika
                var filter = Builders<User>.Filter.ElemMatch(u => u.KreiraniResursi, r => r.Id == id);
                var update = Builders<User>.Update.PullFilter(u => u.KreiraniResursi, r => r.Id == id);
                await usersCollection.UpdateManyAsync(filter, update);
                
                // 2. Pronađi sve eventove koji sadrže ovaj resurs i ukloni korisnika iz njih
                var eventsWithResource = await eventsCollection.Find(e => e.Resursi.Any(r => r.Id == id)).ToListAsync();
                foreach (var ev in eventsWithResource)
                {
                    // Ukloni resurs iz Events.Resursi
                    var eventFilter = Builders<Event>.Filter.Eq(e => e.Id, ev.Id);
                    var eventUpdate = Builders<Event>.Update.PullFilter(e => e.Resursi, r => r.Id == id);
                    await eventsCollection.UpdateOneAsync(eventFilter, eventUpdate);
                    
                    // Ukloni event ID iz PrijavljeniEventovi korisnika
                    var userFilter = Builders<User>.Filter.Eq(u => u.Id, userId);
                    var userUpdate = Builders<User>.Update.Pull(u => u.PrijavljeniEventovi, ev.Id);
                    await usersCollection.UpdateOneAsync(userFilter, userUpdate);
                    
                    // Ukloni korisnika iz PrijavljeniDobavljaci eventa
                    var eventUpdate2 = Builders<Event>.Update.Pull(e => e.PrijavljeniDobavljaci, userId);
                    await eventsCollection.UpdateOneAsync(eventFilter, eventUpdate2);
                    
                    // Ukloni korisnika iz svakog dana eventa
                    if (ev.Dani != null)
                    {
                        foreach (var dan in ev.Dani)
                        {
                            if (dan.PrijavljeniDobavljaci != null && dan.PrijavljeniDobavljaci.Contains(userId))
                            {
                                var danFilter = Builders<Event>.Filter.And(
                                    Builders<Event>.Filter.Eq(e => e.Id, ev.Id),
                                    Builders<Event>.Filter.ElemMatch(e => e.Dani, d => d.Datum == dan.Datum)
                                );
                                var danUpdate = Builders<Event>.Update.Pull("Dani.$.PrijavljeniDobavljaci", userId);
                                await eventsCollection.UpdateOneAsync(danFilter, danUpdate);
                            }
                        }
                    }
                }
                
                return true;
            }
            return false;
        }

        
    }
}