using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Driver;
using System.Text.Json;

namespace Eventura.API.Services
{
    public class CustomIconService
    {
        private readonly IMongoCollection<CustomIcon> _customIconsCollection;

        public CustomIconService(IMongoDatabase database)
        {
            _customIconsCollection = database.GetCollection<CustomIcon>("CustomIcons");
        }

        public async Task<List<CustomIconDto>> GetAllAsync()
        {
            var icons = await _customIconsCollection.Find(_ => true).ToListAsync();
            return icons.Select(icon => new CustomIconDto
            {
                Id = icon.Id,
                Naziv = icon.Naziv,
                Opis = icon.Opis,
                Kategorija = icon.Kategorija,
                Slika = icon.Slika,
                VlasnikId = icon.VlasnikId,
                Javno = icon.Javno,
                DatumKreiranja = icon.DatumKreiranja,
                BrojKoriscenja = icon.BrojKoriscenja
            }).ToList();
        }

        public async Task<CustomIconDto?> GetByIdAsync(string id)
        {
            var icon = await _customIconsCollection.Find(i => i.Id == id).FirstOrDefaultAsync();
            if (icon == null) return null;

            return new CustomIconDto
            {
                Id = icon.Id,
                Naziv = icon.Naziv,
                Opis = icon.Opis,
                Kategorija = icon.Kategorija,
                Slika = icon.Slika,
                VlasnikId = icon.VlasnikId,
                Javno = icon.Javno,
                DatumKreiranja = icon.DatumKreiranja,
                BrojKoriscenja = icon.BrojKoriscenja
            };
        }

        public async Task<List<CustomIconDto>> GetByCategoryAsync(string kategorija)
        {
            // Dohvati samo javne ikone iz kategorije
            var publicIcons = await _customIconsCollection.Find(i => i.Kategorija == kategorija && i.Javno).ToListAsync();
            
            return publicIcons.Select(icon => new CustomIconDto
            {
                Id = icon.Id,
                Naziv = icon.Naziv,
                Opis = icon.Opis,
                Kategorija = icon.Kategorija,
                Slika = icon.Slika,
                VlasnikId = icon.VlasnikId,
                Javno = icon.Javno,
                DatumKreiranja = icon.DatumKreiranja,
                BrojKoriscenja = icon.BrojKoriscenja
            }).ToList();
        }

        public async Task<List<CustomIconDto>> GetByOwnerAsync(string vlasnikId)
        {
            var icons = await _customIconsCollection.Find(i => i.VlasnikId == vlasnikId).ToListAsync();
            return icons.Select(icon => new CustomIconDto
            {
                Id = icon.Id,
                Naziv = icon.Naziv,
                Opis = icon.Opis,
                Kategorija = icon.Kategorija,
                Slika = icon.Slika,
                VlasnikId = icon.VlasnikId,
                Javno = icon.Javno,
                DatumKreiranja = icon.DatumKreiranja,
                BrojKoriscenja = icon.BrojKoriscenja
            }).ToList();
        }

        public async Task<CustomIconDto> CreateAsync(CustomIconDto iconDto)
        {
            var icon = new CustomIcon
            {
                Naziv = iconDto.Naziv,
                Opis = iconDto.Opis,
                Kategorija = iconDto.Kategorija,
                Slika = iconDto.Slika,
                VlasnikId = iconDto.VlasnikId,
                Javno = iconDto.Javno,
                DatumKreiranja = DateTime.UtcNow,
                BrojKoriscenja = 0
            };

            await _customIconsCollection.InsertOneAsync(icon);
            iconDto.Id = icon.Id;
            return iconDto;
        }

        public async Task<bool> UpdateAsync(string id, CustomIconDto iconDto)
        {
            var update = Builders<CustomIcon>.Update
                .Set(i => i.Naziv, iconDto.Naziv)
                .Set(i => i.Opis, iconDto.Opis)
                .Set(i => i.Kategorija, iconDto.Kategorija)
                .Set(i => i.Slika, iconDto.Slika)
                .Set(i => i.Javno, iconDto.Javno);

            var result = await _customIconsCollection.UpdateOneAsync(i => i.Id == id, update);
            return result.ModifiedCount > 0;
        }

        public async Task<bool> DeleteAsync(string id)
        {
            var result = await _customIconsCollection.DeleteOneAsync(i => i.Id == id);
            return result.DeletedCount > 0;
        }

        public async Task<bool> IncrementUsageAsync(string id)
        {
            var update = Builders<CustomIcon>.Update.Inc(i => i.BrojKoriscenja, 1);
            var result = await _customIconsCollection.UpdateOneAsync(i => i.Id == id, update);
            return result.ModifiedCount > 0;
        }

        public async Task<List<string>> GetCategoriesAsync()
        {
            // Dohvati samo javne ikone
            var publicIcons = await _customIconsCollection.Find(i => i.Javno).ToListAsync();
            
            // Izvuci kategorije
            var categories = publicIcons.Select(i => i.Kategorija)
                .Where(c => !string.IsNullOrEmpty(c))
                .Distinct()
                .ToList();
            
            return categories;
        }
    }
} 