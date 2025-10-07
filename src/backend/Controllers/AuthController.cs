using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Microsoft.AspNetCore.Authorization;
using Eventura.API.DTOs;
using System.Linq;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using System.Text;

namespace Eventura.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    private readonly UserService _userService;
    private readonly IConfiguration _configuration;

    public AuthController(AuthService authService, UserService userService, IConfiguration configuration)
    {
        _authService = authService;
        _userService = userService;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        try
        {
            var token = await _authService.RegisterAsync(request);

            if (token == null)
                return Ok(new { message = "Verifikacioni email je poslat na vašu email adresu. Molimo proverite svoj inbox i kliknite na link za verifikaciju." });

            return Ok(new { token });
        }
        catch (InvalidOperationException ex)
        {
            if (ex.Message.Contains("već postoji"))
            {
                return BadRequest(new { message = "Korisnik sa datim emailom već postoji." });
            }
            return BadRequest(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Greška pri registraciji. Molimo pokušajte ponovo." });
        }
    }


    [HttpGet("verify-email")]
    public async Task<IActionResult> VerifyEmail([FromQuery] string token)
    {
        if (string.IsNullOrEmpty(token))
        {
            return BadRequest(new { message = "Verifikacioni token je obavezan." });
        }

        try
        {
            var jwtToken = await _authService.VerifyEmailAsync(token);
            if (jwtToken == null)
            {
                return BadRequest(new { message = "Nevažeći ili istekli verifikacioni token." });
            }

            return Ok(new
            {
                message = "Email je uspešno verifikovan! Sada možete da se prijavite.",
                token = jwtToken
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Greška pri verifikaciji email-a. Pokušajte ponovo." });
        }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var token = await _authService.LoginAsync(request);
        if (token == null)
            return Unauthorized(new { message = "Pogrešan email ili lozinka." });

        // Izvuci userId iz generisanog JWT-a
        var handler = new JwtSecurityTokenHandler();
        var jwt = handler.ReadJwtToken(token);
        var userId = jwt.Claims.FirstOrDefault(c => c.Type == "id")?.Value;

        // Generiši i sačuvaj refresh token
        var refreshToken = TokenService.GenerateRefreshToken();
        if (!string.IsNullOrEmpty(userId))
        {
            await _userService.UpdateRefreshToken(userId, refreshToken);
        }

        return Ok(new { token, refreshToken });
    }

    [HttpGet("debug/pending-registrations")]
    public async Task<IActionResult> GetPendingRegistrations()
    {
        try
        {
            var pendingRegistrations = await _authService.GetPendingRegistrationsAsync();
            return Ok(pendingRegistrations);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpDelete("debug/delete-user/{email}")]
    public async Task<IActionResult> DeleteUser(string email)
    {
        try
        {
            var success = await _authService.DeleteUserAsync(email);
            if (success)
            {
                return Ok(new { message = "Korisnik je uspešno obrisan." });
            }
            return NotFound(new { message = "Korisnik nije pronađen." });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .ToList();
            return BadRequest(new { message = string.Join(", ", errors) });
        }

        var userId = User.FindFirst("id")?.Value;
        if (string.IsNullOrEmpty(userId))
        {
            return BadRequest(new { message = "Nema korisničkog ID-a u tokenu." });
        }

        var success = await _authService.ChangePasswordAsync(userId, request.CurrentPassword, request.NewPassword);

        if (!success)
            return BadRequest(new { message = "Trenutna lozinka je pogrešna." });

        return Ok(new { message = "Lozinka je uspešno promenjena." });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .ToList();
            return BadRequest(new { message = string.Join(", ", errors) });
        }

        var success = await _authService.ForgotPasswordAsync(request.Email);

        if (!success)
            return BadRequest(new { message = "Email adresa nije pronađena u sistemu." });

        return Ok(new { message = "Email sa instrukcijama za oporavak lozinke je poslat." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            var errors = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .ToList();
            return BadRequest(new { message = string.Join(", ", errors) });
        }

        var success = await _authService.ResetPasswordAsync(request.Email, request.NewPassword, request.Token);

        if (!success)
            return BadRequest(new { message = "Email adresa nije pronađena u sistemu." });

        return Ok(new { message = "Lozinka je uspešno promenjena." });
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequest request)
    {
        // Dobij ClaimsPrincipal iz istekao tokena
        var principal = TokenService.GetPrincipalFromExpiredToken(request.AccessToken, _configuration["Jwt:Key"]!);
        if (principal == null) return Unauthorized();

        // Izvuci userId iz claim-a (pretpostavljamo da je tip "id")
        var userId = principal.Claims.FirstOrDefault(c => c.Type == "id")?.Value;
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        // Dohvati sačuvani refresh token iz baze
        var savedRefreshToken = await _userService.GetRefreshToken(userId);
        if (savedRefreshToken != request.RefreshToken) return Unauthorized();

        // Generiši novi access token korišćenjem istih JWT postavki kao i ostatak aplikacije
        var jwtKey = _configuration["Jwt:Key"];
        var jwtIssuer = _configuration["Jwt:Issuer"];
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(principal.Claims),
            Expires = DateTime.UtcNow.AddHours(2),
            Issuer = jwtIssuer,
            Audience = jwtIssuer,
            SigningCredentials = creds
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var createdToken = tokenHandler.CreateToken(tokenDescriptor);
        var newAccessToken = tokenHandler.WriteToken(createdToken);

        // Generiši novi refresh token
        var newRefreshToken = TokenService.GenerateRefreshToken();

        // Sačuvaj novi refresh token u bazi
        await _userService.UpdateRefreshToken(userId, newRefreshToken);

        // Vrati response sa novim tokenima
        return Ok(new
        {
            token = newAccessToken,
            refreshToken = newRefreshToken
        });
   
}



}