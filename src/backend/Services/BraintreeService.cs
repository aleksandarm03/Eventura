using Braintree;
using Microsoft.Extensions.Configuration;
using System.Threading.Tasks;
using System;

namespace Eventura.API.Services
{
    public class BraintreeService
    {
        private readonly BraintreeGateway _gateway;

        public BraintreeService(IConfiguration configuration)
        {
            _gateway = new BraintreeGateway
            {
                Environment = Braintree.Environment.SANDBOX, // ili PRODUCTION
                MerchantId = configuration["Braintree:MerchantId"],
                PublicKey = configuration["Braintree:PublicKey"],
                PrivateKey = configuration["Braintree:PrivateKey"]
            };
        }

        public async Task<string> GenerateClientTokenAsync()
        {
            try
            {
                var result = await _gateway.ClientToken.GenerateAsync();
                return result;
            }
            catch (Exception ex)
            {
                Console.WriteLine("GREŠKA U GENERISANJU CLIENT TOKENA: " + ex.Message);
                throw new Exception("Greška pri generisanju client tokena: " + ex.Message);
            }
        }

        public async Task<Result<Transaction>> CreateTransactionAsync(decimal amount, string paymentMethodNonce, string currency = "RSD", string? orderId = null)
        {
            var request = new TransactionRequest
            {
                Amount = amount,
                PaymentMethodNonce = paymentMethodNonce,
                Options = new TransactionOptionsRequest
                {
                    SubmitForSettlement = true
                },
                CurrencyIsoCode = currency
            };
            if (!string.IsNullOrEmpty(orderId))
                request.OrderId = orderId;

            return await _gateway.Transaction.SaleAsync(request);
        }
    }
} 