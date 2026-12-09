using Microsoft.AspNetCore.Authorization;
using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Eventura.API.DTOs;
using Eventura.API.Models;

[ApiController]
[Route("api/[controller]")]
public class RatingController : ControllerBase
{
    private readonly RatingService _ratingService;

    public RatingController(RatingService ratingService)
    {
        _ratingService = ratingService;
    }

    [HttpPost]
    public async Task<IActionResult> AddOrUpdate([FromBody] RatingDto dto)
    {
        dto.UserId = User.UserId();
        if (dto.Value < 1 || dto.Value > 5)
            return BadRequest("Rating value must be between 1 and 5.");
        var rating = await _ratingService.AddOrUpdateAsync(dto.UserId, dto.Value);
        return Ok(rating);
    }

    [HttpGet("{userId}")]
    [SelfOnly("userId")]
    public async Task<IActionResult> GetByUserId(string userId)
    {
        var rating = await _ratingService.GetByUserIdAsync(userId);
        if (rating == null) return NotFound();
        return Ok(rating);
    }

    [HttpGet("average")]
    [AllowAnonymous]
    public async Task<IActionResult> GetAverage()
    {
        var avg = await _ratingService.GetAverageAsync();
        return Ok(avg);
    }

    [HttpDelete("{userId}")]
    [SelfOnly("userId")]
    public async Task<IActionResult> DeleteByUserId(string userId)
    {
        await _ratingService.DeleteByUserIdAsync(userId);
        return NoContent();
    }

    [HttpGet("count")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCount()
    {
        var count = await _ratingService.GetCountAsync();
        return Ok(count);
    }
} 