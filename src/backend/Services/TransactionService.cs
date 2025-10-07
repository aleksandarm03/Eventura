using Eventura.API.Models;
using Eventura.API.DTOs;
using MongoDB.Driver;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Eventura.API.Services
{
    public class TransactionService
    {
        private readonly IMongoCollection<Transaction> _transactionsCollection;

        public TransactionService(IMongoDatabase database)
        {
            _transactionsCollection = database.GetCollection<Transaction>("Transactions");
        }

        public async Task<List<TransactionDto>> GetAllAsync()
        {
            var transactions = await _transactionsCollection.Find(_ => true).ToListAsync();
            return transactions.ConvertAll(ToDto);
        }

        public async Task<TransactionDto?> GetByIdAsync(string id)
        {
            var transaction = await _transactionsCollection.Find(t => t.Id == id).FirstOrDefaultAsync();
            return transaction == null ? null : ToDto(transaction);
        }

        public async Task<List<TransactionDto>> GetByUserIdAsync(string userId)
        {
            var transactions = await _transactionsCollection.Find(t => t.UserId == userId).ToListAsync();
            return transactions.ConvertAll(ToDto);
        }

        public async Task CreateAsync(TransactionDto dto)
        {
            var transaction = new Transaction
            {
                Id = dto.Id,
                UserId = dto.UserId,
                Amount = dto.Amount,
                Currency = dto.Currency,
                Status = dto.Status,
                PaymentType = dto.PaymentType,
                BraintreeTransactionId = dto.BraintreeTransactionId,
                CreatedAt = dto.CreatedAt,
                Description = dto.Description
            };
            await _transactionsCollection.InsertOneAsync(transaction);
        }

        public static TransactionDto ToDto(Transaction t) => new TransactionDto
        {
            Id = t.Id,
            UserId = t.UserId,
            Amount = t.Amount,
            Currency = t.Currency,
            Status = t.Status,
            PaymentType = t.PaymentType,
            BraintreeTransactionId = t.BraintreeTransactionId,
            CreatedAt = t.CreatedAt,
            Description = t.Description
        };
    }
} 