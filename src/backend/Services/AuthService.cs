using Eventura.API.Infrastructure;
using MongoDB.Driver;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using BCrypt.Net;
using Eventura.API.Enums;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;

namespace Eventura.API.Services
{
    public class AuthService
    {
        private readonly IMongoCollection<User> _users;
        private readonly IMongoCollection<PendingRegistration> _pendingRegistrations;
        private readonly IConfiguration _configuration;
        private readonly GmailService _gmailService;

        public AuthService(IMongoDatabase database, IConfiguration configuration, GmailService gmailService)
        {
            _users = database.GetCollection<User>("Users");
            _pendingRegistrations = database.GetCollection<PendingRegistration>("PendingRegistrations");
            _configuration = configuration;
            _gmailService = gmailService;
        }

        public async Task<string?> RegisterAsync(RegisterRequest request)
        {
            // Osnovna validacija emaila i lozinke
            if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains("@"))
                throw new InvalidOperationException("Neispravan email.");
            if (string.IsNullOrWhiteSpace(request.Lozinka) || request.Lozinka.Length < 6)
                throw new InvalidOperationException("Lozinka mora imati najmanje 6 karaktera.");

            var dozvoljeneUloge = new[] { nameof(UserRole.KORISNIK), nameof(UserRole.ORGANIZATOR), nameof(UserRole.DOBAVLJAC) };
            if (!dozvoljeneUloge.Contains(request.Role?.ToUpperInvariant()))
                throw new InvalidOperationException("Neispravna uloga.");

            // Validacija JMBG-a ako je prosleđen
            if (!string.IsNullOrWhiteSpace(request.JMBG))
            {
                // Ukloni razmake i specijalne karaktere
                var cleanJMBG = request.JMBG.Replace(" ", "").Replace("-", "");
                
                // Proveri da li je tačno 13 karaktera
                if (cleanJMBG.Length != 13)
                    throw new InvalidOperationException("JMBG mora imati tačno 13 cifara.");
                
                // Proveri da li su svi karakteri cifre
                if (!cleanJMBG.All(char.IsDigit))
                    throw new InvalidOperationException("JMBG može sadržati samo cifre.");
            }

            // Proveri da li korisnik već postoji
            var existingUser = await _users.Find(u => u.Email == request.Email).FirstOrDefaultAsync();
            if (existingUser != null)
                throw new InvalidOperationException("Korisnik sa datim emailom već postoji.");

            // Proveri da li već postoji pending registracija
            var existingPending = await _pendingRegistrations.Find(pr => pr.Email == request.Email).FirstOrDefaultAsync();
            if (existingPending != null)
            {
                // Ako je token još važeći, pošalji novi email
                if (existingPending.TokenExpires > DateTime.UtcNow)
                {
                    await SendVerificationEmailAsync(existingPending);
                    return null; // Ne kreiraj korisnika, samo pošalji email
                }
                else
                {
                    // Obriši istekli pending registration
                    await _pendingRegistrations.DeleteOneAsync(pr => pr.Id == existingPending.Id);
                }
            }

            // Generiši verifikacioni token
            var verificationToken = Guid.NewGuid().ToString();
            var tokenExpires = DateTime.UtcNow.AddHours(24);

            // Kreiraj pending registration
            var pendingRegistration = new PendingRegistration
            {
                Id = Guid.NewGuid().ToString(),
                Ime = request.Ime,
                Prezime = request.Prezime,
                Email = request.Email,
                Lozinka = BCrypt.Net.BCrypt.HashPassword(request.Lozinka),
                Pol = request.Pol,
                Grad = request.Grad,
                Telefon = request.Telefon,
                JMBG = request.JMBG,
                Role = request.Role,
                Organizacija = request.Organizacija,
                PreferencijeKorisnika = request.PreferencijeKorisnika,
                VerifikacioniToken = verificationToken,
                TokenExpires = tokenExpires,
                CreatedAt = DateTime.UtcNow
            };

            // Sačuvaj pending registration
            await _pendingRegistrations.InsertOneAsync(pendingRegistration);

            // Pošalji email za verifikaciju
            await SendVerificationEmailAsync(pendingRegistration);

            return null; // Ne kreiraj korisnika, samo pošalji email
        }

        private async Task SendVerificationEmailAsync(PendingRegistration pendingRegistration)
        {
            try
            {
                var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                await _gmailService.SendEmailVerificationAsync(
                    pendingRegistration.Email,
                    $"{pendingRegistration.Ime} {pendingRegistration.Prezime}",
                    pendingRegistration.VerifikacioniToken,
                    baseUrl
                );
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri slanju email verifikacije: {ex.Message}");
                throw new InvalidOperationException("Greška pri slanju email verifikacije. Pokušajte ponovo.");
            }
        }

        public async Task<string?> VerifyEmailAsync(string token)
        {
            // Prvo pronađi pending registration sa datim tokenom
            var pendingRegistration = await _pendingRegistrations.Find(pr => pr.VerifikacioniToken == token).FirstOrDefaultAsync();
            
            if (pendingRegistration == null)
            {
                // Ako nema pending registration, proveri da li korisnik već postoji sa tim tokenom
                var existingVerifiedUser = await _users.Find(u => u.EmailVerifikacioniToken == token && u.EmailVerifikovan == true).FirstOrDefaultAsync();
                if (existingVerifiedUser != null)
                {
                    // Korisnik je već verifikovan sa ovim tokenom, vrati JWT token
                    return GenerateJwtToken(existingVerifiedUser);
                }
                
                // Token ne postoji ni u pending ni u verifikovanim korisnicima
                return null;
            }

            // Proveri da li je token istekao
            if (pendingRegistration.TokenExpires < DateTime.UtcNow)
            {
                // Obriši istekli pending registration
                await _pendingRegistrations.DeleteOneAsync(pr => pr.Id == pendingRegistration.Id);
                return null;
            }

            // Proveri da li korisnik već postoji (duplikat email)
            var existingUser = await _users.Find(u => u.Email == pendingRegistration.Email).FirstOrDefaultAsync();
            if (existingUser != null)
            {
                // Obriši pending registration jer korisnik već postoji
                await _pendingRegistrations.DeleteOneAsync(pr => pr.Id == pendingRegistration.Id);
                return null;
            }

            // Kreiraj novog korisnika
            var user = new User
            {
                Ime = pendingRegistration.Ime,
                Prezime = pendingRegistration.Prezime,
                Email = pendingRegistration.Email,
                Grad = pendingRegistration.Grad ?? "Nepoznato",
                Pol = pendingRegistration.Pol ?? "Nepoznato",
                Telefon = pendingRegistration.Telefon ?? "",
                JMBG = pendingRegistration.JMBG,
                Odobreno = true,
                EmailVerifikovan = true,
                EmailVerifikacioniToken = pendingRegistration.VerifikacioniToken,
                EmailVerifikacioniTokenExpires = pendingRegistration.TokenExpires,
                Lozinka = pendingRegistration.Lozinka,
                Role = Enum.TryParse<UserRole>(pendingRegistration.Role, true, out var parsedRole) ? parsedRole : UserRole.KORISNIK,
                KreiraniEventovi = new List<string>(),
                PrijavljeniEventovi = new List<string>(),
                KreiraniResursi = new List<Resource>(),
                Organizacija = pendingRegistration.Organizacija,
                Balans = 0,
                KorisnikovePreferencije = pendingRegistration.PreferencijeKorisnika,
                CRM = false // Novi korisnik nije popunio preferencije
            };

            // Sačuvaj korisnika u bazu
            await _users.InsertOneAsync(user);

            // Obriši pending registration
            await _pendingRegistrations.DeleteOneAsync(pr => pr.Id == pendingRegistration.Id);

            // Pošalji welcome email
            try
            {
                switch (user.Role)
                {
                    case UserRole.ORGANIZATOR:
                        await _gmailService.SendWelcomeEmailForOrganizerAsync(user.Email, $"{user.Ime} {user.Prezime}");
                        break;
                    case UserRole.DOBAVLJAC:
                        await _gmailService.SendWelcomeEmailForSupplierAsync(user.Email, $"{user.Ime} {user.Prezime}");
                        break;
                    case UserRole.KORISNIK:
                    default:
                        await _gmailService.SendWelcomeEmailForVisitorAsync(user.Email, $"{user.Ime} {user.Prezime}");
                        break;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri slanju welcome email-a: {ex.Message}");
            }

            return GenerateJwtToken(user);
        }

        public async Task<string?> LoginAsync(LoginRequest request)
        {
            var user = await _users.Find(u => u.Email == request.Email).FirstOrDefaultAsync();
            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Lozinka, user.Lozinka))
                return null;

            return GenerateJwtToken(user);
        }

        public async Task<bool> ChangePasswordAsync(string userId, string currentPassword, string newPassword)
        {
            // Pronađi korisnika
            var user = await _users.Find(u => u.Id.ToString() == userId).FirstOrDefaultAsync();
            if (user == null)
                return false;

            // Proveri trenutnu lozinku
            if (!BCrypt.Net.BCrypt.Verify(currentPassword, user.Lozinka))
                return false;

            // Hash-uj novu lozinku
            var hashedNewPassword = BCrypt.Net.BCrypt.HashPassword(newPassword);

            // Ažuriraj lozinku u bazi
            var update = Builders<User>.Update.Set(u => u.Lozinka, hashedNewPassword);
            var result = await _users.UpdateOneAsync(u => u.Id == user.Id, update);

            return result.ModifiedCount > 0;
        }

        public async Task<bool> ForgotPasswordAsync(string email)
        {
            // Pronađi korisnika po email-u
            var user = await _users.Find(u => u.Email == email).FirstOrDefaultAsync();
            if (user == null)
                return false;

            // Generiši reset token
            var resetToken = Guid.NewGuid().ToString();
            var tokenExpires = DateTime.UtcNow.AddHours(1); // Token važi 1 sat

            // Sačuvaj reset token u bazi
            var update = Builders<User>.Update
                .Set(u => u.PasswordResetToken, resetToken)
                .Set(u => u.PasswordResetTokenExpires, tokenExpires);
            
            var result = await _users.UpdateOneAsync(u => u.Id == user.Id, update);
            if (result.ModifiedCount == 0)
                return false;

            // Pošalji email sa reset linkom
            try
            {
                var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                await _gmailService.SendPasswordResetEmailAsync(
                    user.Email,
                    $"{user.Ime} {user.Prezime}",
                    resetToken,
                    baseUrl
                );
                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri slanju password reset email-a: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> ResetPasswordAsync(string email, string newPassword, string resetToken = null)
        {
            // Pronađi korisnika po email-u
            var user = await _users.Find(u => u.Email == email).FirstOrDefaultAsync();
            if (user == null)
                return false;

            // Reset token iz email-a je obavezan
            if (string.IsNullOrEmpty(resetToken) || user.PasswordResetToken != resetToken)
                return false;

            if (user.PasswordResetTokenExpires == null || user.PasswordResetTokenExpires < DateTime.UtcNow)
                return false;

            // Hash-uj novu lozinku
            var hashedNewPassword = BCrypt.Net.BCrypt.HashPassword(newPassword);

            // Ažuriraj lozinku i obriši reset token
            var update = Builders<User>.Update
                .Set(u => u.Lozinka, hashedNewPassword)
                .Unset(u => u.PasswordResetToken)
                .Unset(u => u.PasswordResetTokenExpires);
            
            var result = await _users.UpdateOneAsync(u => u.Id == user.Id, update);

            return result.ModifiedCount > 0;
        }

        public async Task<string?> GenerateTokenForUserAsync(string userId)
        {
            var user = await _users.Find(u => u.Id == userId).FirstOrDefaultAsync();
            return user == null ? null : GenerateJwtToken(user);
        }

        private string GenerateJwtToken(User user)
        {
            var jwtKey = _configuration["Jwt:Key"];
            var jwtIssuer = _configuration["Jwt:Issuer"];

            var claims = new List<Claim>
            {
                new Claim("id", user.Id.ToString()),
                new Claim("email", user.Email),
                new Claim("role", user.Role.ToString()), 
                new Claim(ClaimTypes.Role, user.Role.ToString()),
                new Claim("grad", user.Grad ?? "") // Dodajemo grad kao claim
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtIssuer,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(14),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<List<PendingRegistration>> GetPendingRegistrationsAsync()
        {
            return await _pendingRegistrations.Find(_ => true).ToListAsync();
        }

        public async Task<bool> DeleteUserAsync(string email)
        {
            var result = await _users.DeleteOneAsync(u => u.Email == email);
            return result.DeletedCount > 0;
        }
    }
}
