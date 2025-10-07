using MongoDB.Bson.Serialization.Attributes;
using Eventura.API.Models;

namespace Eventura.API.DTOs
{
    [BsonIgnoreExtraElements]
    public class RegisterRequest
    {
        public required string Ime { get; set; }
        public required string Prezime { get; set; }
        public required string Email { get; set; }
        public required string Lozinka { get; set; }
        public string? Pol { get; set; } = null;
        public string? Grad { get; set; } = null;
        public string? Telefon { get; set; } = null;
        public string? JMBG { get; set; } = null;
        public required string Role { get; set; } = "KORISNIK";
        public List<string> KreiraniEventovi { get; set; } = new();
        public List<string> PrijavljeniEventovi { get; set; } = new();
        public User.OrganizacijaInfo? Organizacija { get; set; }
        public User.PreferencijeKorisnika? PreferencijeKorisnika { get; set; }
    }

    // DTO za privremeno čuvanje podataka o registraciji
    [BsonIgnoreExtraElements]
    public class PendingRegistration
    {
        public string Id { get; set; } = string.Empty;
        public string Ime { get; set; } = string.Empty;
        public string Prezime { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Lozinka { get; set; } = string.Empty;
        public string? Pol { get; set; } = null;
        public string? Grad { get; set; } = null;
        public string? Telefon { get; set; } = null;
        public string? JMBG { get; set; } = null;
        public string Role { get; set; } = "KORISNIK";
        public DateTime DatumKreiranja { get; set; } = DateTime.UtcNow;
        public bool EmailPotvrdjen { get; set; } = false;
        public string? EmailToken { get; set; } = null;
        public DateTime? EmailTokenExpiry { get; set; } = null;
        
        // Dodatna polja koja se koriste u AuthService
        public User.OrganizacijaInfo? Organizacija { get; set; } = null;
        public User.PreferencijeKorisnika? PreferencijeKorisnika { get; set; } = null;
        public string VerifikacioniToken { get; set; } = string.Empty;
        public DateTime TokenExpires { get; set; } = DateTime.UtcNow;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}