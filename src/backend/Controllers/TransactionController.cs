using Microsoft.AspNetCore.Authorization;
using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Eventura.API.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TransactionController : ControllerBase
    {
        private readonly TransactionService _transactionService;

        public TransactionController(TransactionService transactionService)
        {
            _transactionService = transactionService;
        }

        [HttpGet]
        [Authorize(Roles = Access.Admin)]
        public async Task<ActionResult<List<TransactionDto>>> GetAll() =>
            await _transactionService.GetAllAsync();

        [HttpGet("{id}")]
        public async Task<ActionResult<TransactionDto>> Get(string id)
        {
            var transaction = await _transactionService.GetByIdAsync(id);
            if (transaction is null || !User.IsSelf(transaction.UserId))
                return NotFound();
            return transaction;
        }

        [HttpGet("user/{userId}")]
        [SelfOnly("userId")]
        public async Task<ActionResult<List<TransactionDto>>> GetByUserId(string userId)
        {
            var transactions = await _transactionService.GetByUserIdAsync(userId);
            return transactions;
        }

        [HttpPost]
        [Authorize(Roles = Access.Admin)]
        public async Task<IActionResult> Create(TransactionDto newTransaction)
        {
            await _transactionService.CreateAsync(newTransaction);
            return CreatedAtAction(nameof(Get), new { id = newTransaction.Id }, newTransaction);
        }
    }
} 