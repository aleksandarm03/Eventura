using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace Eventura.API.Services
{
    public static class TokenService
    {
        // Napomena: Generisanje access tokena koristi se iz AuthService-a sa appsettings ključem.

        // -------------------- GENERISANJE REFRESH TOKENA --------------------
        public static string GenerateRefreshToken()
        {
            return Convert.ToBase64String(Guid.NewGuid().ToByteArray());
        }

        // -------------------- DEKODIRANJE ISTEKLOG TOKENA --------------------
        public static ClaimsPrincipal GetPrincipalFromExpiredToken(string token, string jwtKey)
        {
            var tokenValidationParameters = new TokenValidationParameters
            {
                ValidateAudience = false,
                ValidateIssuer = false,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
                ValidateLifetime = false // ignorisanje isteka tokena
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            try
            {
                var principal = tokenHandler.ValidateToken(token, tokenValidationParameters, out SecurityToken securityToken);

                if (!(securityToken is JwtSecurityToken jwtToken) ||
                    !jwtToken.Header.Alg.Equals(SecurityAlgorithms.HmacSha256, StringComparison.InvariantCultureIgnoreCase))
                    return null;

                return principal;
            }
            catch
            {
                return null;
            }
        }

        // -------------------- KREIRANJE CLAIMS ZA KORISNIKA --------------------
        public static IEnumerable<Claim> GetClaimsForUser(string userId, string email, string role)
        {
            return new[]
            {
                new Claim("id", userId),
                new Claim(ClaimTypes.Email, email),
                new Claim(ClaimTypes.Role, role)
            };
        }
    }
}
