using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;

namespace Eventura.API.Services
{
    public class QRTokenService
    {
        private readonly byte[] _secret;

        public QRTokenService(IConfiguration configuration)
        {
            // Reuse JWT key as HMAC secret for QR tokens
            var jwtSection = configuration.GetSection("Jwt");
            var key = jwtSection["Key"] ?? "default_dev_qr_secret_change_me";
            _secret = Encoding.UTF8.GetBytes(key);
        }

        public string GenerateToken(object payload)
        {
            var json = JsonSerializer.Serialize(payload);
            var payloadBytes = Encoding.UTF8.GetBytes(json);
            var payloadB64 = Base64UrlEncode(payloadBytes);

            var signature = ComputeHmacSha256(payloadB64);
            var sigB64 = Base64UrlEncode(signature);

            return $"{payloadB64}.{sigB64}";
        }

        public bool TryValidateToken<T>(string token, out T? payloadObj)
        {
            payloadObj = default;
            if (string.IsNullOrWhiteSpace(token)) return false;

            var parts = token.Split('.');
            if (parts.Length != 2) return false;

            var payloadB64 = parts[0];
            var sigB64 = parts[1];

            var expectedSig = Base64UrlEncode(ComputeHmacSha256(payloadB64));
            if (!CryptographicEquals(sigB64, expectedSig)) return false;

            try
            {
                var payloadBytes = Base64UrlDecode(payloadB64);
                payloadObj = JsonSerializer.Deserialize<T>(payloadBytes);

                return payloadObj != null;
            }
            catch
            {
                return false;
            }
        }

        private byte[] ComputeHmacSha256(string data)
        {
            using var hmac = new HMACSHA256(_secret);
            return hmac.ComputeHash(Encoding.UTF8.GetBytes(data));
        }

        private static string Base64UrlEncode(byte[] input)
        {
            return Convert.ToBase64String(input)
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }

        private static byte[] Base64UrlDecode(string input)
        {
            string padded = input
                .Replace('-', '+')
                .Replace('_', '/');
            switch (padded.Length % 4)
            {
                case 2: padded += "=="; break;
                case 3: padded += "="; break;
            }
            return Convert.FromBase64String(padded);
        }

        private static bool CryptographicEquals(string a, string b)
        {
            var aBytes = Encoding.UTF8.GetBytes(a);
            var bBytes = Encoding.UTF8.GetBytes(b);
            if (aBytes.Length != bBytes.Length) return false;
            int diff = 0;
            for (int i = 0; i < aBytes.Length; i++) diff |= aBytes[i] ^ bBytes[i];
            return diff == 0;
        }
    }
}


