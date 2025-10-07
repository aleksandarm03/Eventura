using System.ComponentModel.DataAnnotations;

namespace Eventura.API.DTOs
{
    public class ResetPasswordRequest
    {
        [Required(ErrorMessage = "Email je obavezan")]
        [EmailAddress(ErrorMessage = "Neispravan format email adrese")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Nova lozinka je obavezna")]
        [MinLength(6, ErrorMessage = "Lozinka mora imati najmanje 6 karaktera")]
        public string NewPassword { get; set; } = string.Empty;

        public string? Token { get; set; }
    }
} 