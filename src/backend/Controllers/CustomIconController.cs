using Microsoft.AspNetCore.Mvc;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CustomIconController : ControllerBase
    {
        private readonly CustomIconService _customIconService;

        public CustomIconController(CustomIconService customIconService)
        {
            _customIconService = customIconService;
        }

        [HttpGet]
        public async Task<ActionResult<List<CustomIconDto>>> GetAll()
        {
            var icons = await _customIconService.GetAllAsync();
            return Ok(icons);
        }

        [HttpGet("{id:length(24)}")]
        public async Task<ActionResult<CustomIconDto>> GetById(string id)
        {
            var icon = await _customIconService.GetByIdAsync(id);
            if (icon == null)
                return NotFound();
            return Ok(icon);
        }

        [HttpGet("category/{kategorija}")]
        public async Task<ActionResult<List<CustomIconDto>>> GetByCategory(string kategorija)
        {
            var icons = await _customIconService.GetByCategoryAsync(kategorija);
            return Ok(icons);
        }

        [HttpGet("my-icons")]
        [Authorize]
        public async Task<ActionResult<List<CustomIconDto>>> GetMyIcons()
        {
            var userId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (string.IsNullOrEmpty(userId))
                return Unauthorized("Nije moguće pronaći ID korisnika u tokenu.");

            var icons = await _customIconService.GetByOwnerAsync(userId);
            return Ok(icons);
        }

        [HttpGet("categories")]
        public async Task<ActionResult<List<string>>> GetCategories()
        {
            var categories = await _customIconService.GetCategoriesAsync();
            return Ok(categories);
        }

        [HttpPost]
        [Authorize]
        public async Task<ActionResult<CustomIconDto>> Create([FromBody] CustomIconDto newIcon)
        {
            Console.WriteLine("CustomIcon Create endpoint called");
            Console.WriteLine($"Authorization header: {Request.Headers["Authorization"]}");
            
            var userId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            Console.WriteLine($"Extracted userId: {userId}");
            
            if (string.IsNullOrEmpty(userId))
                return Unauthorized("Nije moguće pronaći ID korisnika u tokenu.");

            newIcon.VlasnikId = userId;
            var createdIcon = await _customIconService.CreateAsync(newIcon);
            return CreatedAtAction(nameof(GetById), new { id = createdIcon.Id }, createdIcon);
        }

        [HttpPut("{id:length(24)}")]
        [Authorize]
        public async Task<IActionResult> Update(string id, [FromBody] CustomIconDto updatedIcon)
        {
            var existingIcon = await _customIconService.GetByIdAsync(id);
            if (existingIcon == null)
                return NotFound();

            var userId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (string.IsNullOrEmpty(userId) || existingIcon.VlasnikId != userId)
                return Unauthorized("Nemate dozvolu da menjate ovu ikonu.");

            updatedIcon.Id = id;
            updatedIcon.VlasnikId = userId; // Osiguraj da vlasnik ostaje isti
            var result = await _customIconService.UpdateAsync(id, updatedIcon);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpDelete("{id:length(24)}")]
        [Authorize]
        public async Task<IActionResult> Delete(string id)
        {
            var existingIcon = await _customIconService.GetByIdAsync(id);
            if (existingIcon == null)
                return NotFound();

            var userId = User.FindFirstValue("id") ?? User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (string.IsNullOrEmpty(userId) || existingIcon.VlasnikId != userId)
                return Unauthorized("Nemate dozvolu da brišete ovu ikonu.");

            var result = await _customIconService.DeleteAsync(id);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpPost("{id:length(24)}/increment-usage")]
        public async Task<IActionResult> IncrementUsage(string id)
        {
            var result = await _customIconService.IncrementUsageAsync(id);
            return result ? NoContent() : NotFound();
        }
    }
} 