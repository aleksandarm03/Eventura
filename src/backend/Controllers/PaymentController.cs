using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using System.Threading.Tasks;
using Eventura.API.DTOs;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using System;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize] // Dodato za JWT zaštitu
    public class PaymentController : ControllerBase
    {
        private readonly BraintreeService _braintreeService;
        private readonly TransactionService _transactionService;

        public PaymentController(BraintreeService braintreeService, TransactionService transactionService)
        {
            _braintreeService = braintreeService;
            _transactionService = transactionService;
        }

        [HttpGet("client-token")]
        public async Task<IActionResult> GetClientToken()
        {
            try
            {
                var token = await _braintreeService.GenerateClientTokenAsync();
                Console.WriteLine("Braintree client token: " + token);
                return Ok(new { clientToken = token });
            }
            catch (Exception ex)
            {
                Console.WriteLine("GREŠKA U GENERISANJU CLIENT TOKENA: " + ex.Message);
                return StatusCode(500, "Greška pri generisanju client tokena: " + ex.Message);
            }
        }

        public class PaymentRequest
        {
            public decimal Amount { get; set; }
            public string PaymentMethodNonce { get; set; } = string.Empty;
            public string PaymentType { get; set; } = "Card"; // Card ili PayPal
            public string Currency { get; set; } = "RSD";
            public string? Description { get; set; }
        }

        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout([FromBody] PaymentRequest request)
        {
            if (request.Amount <= 0 || string.IsNullOrEmpty(request.PaymentMethodNonce))
                return BadRequest("Neispravan zahtev za plaćanje.");

            // Izvuci userId iz JWT tokena
            var userId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized("Nije moguće pronaći ID korisnika u tokenu.");

            var result = await _braintreeService.CreateTransactionAsync(request.Amount, request.PaymentMethodNonce, request.Currency);

            var transactionDto = new TransactionDto
            {
                UserId = userId,
                Amount = request.Amount,
                Currency = request.Currency,
                Status = result.IsSuccess() ? "SUCCESS" : "FAILED",
                PaymentType = request.PaymentType,
                BraintreeTransactionId = result.Target?.Id,
                CreatedAt = System.DateTime.UtcNow,
                Description = request.Description
            };
            await _transactionService.CreateAsync(transactionDto);

            if (result.IsSuccess())
                return Ok(new { success = true, transactionId = result.Target.Id });
            else
                return BadRequest(new { success = false, message = result.Message });
        }
    }
} 