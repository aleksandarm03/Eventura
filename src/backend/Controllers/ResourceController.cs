using Eventura.API.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Services;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ResourceController : ControllerBase
    {
        private readonly ResourceService _resourceService;

        public ResourceController(ResourceService resourceService)
        {
            _resourceService = resourceService;
        }

        [HttpGet]
        public async Task<ActionResult<List<ResourceDto>>> GetAll() =>
            Ok(await _resourceService.GetAllAsync());

        [HttpGet("{id:length(24)}")]
        public async Task<ActionResult<ResourceDto>> GetById(string id)
        {
            var res = await _resourceService.GetByIdAsync(id);
            if (res == null)
                return NotFound();
            return Ok(res);
        }

        [HttpPost]
        public async Task<ActionResult> Create(ResourceDto newResource)
        {
            newResource.VlasnikId = User.UserId();
            var created = await _resourceService.CreateAndReturnAsync(newResource);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id:length(24)}")]
        public async Task<IActionResult> Update(string id, ResourceDto updatedResource)
        {
            var existing = await _resourceService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            if (!User.IsSelf(existing.VlasnikId))
                return Access.Forbidden();

            updatedResource.Id = id;
            updatedResource.VlasnikId = existing.VlasnikId;
            var result = await _resourceService.UpdateAsync(id, updatedResource);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpPatch("{id:length(24)}")]
        public async Task<IActionResult> Patch(string id, [FromBody] Dictionary<string, object> updates)
        {
            var existing = await _resourceService.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            if (!User.IsSelf(existing.VlasnikId))
                return Access.Forbidden();
            foreach (var key in updates.Keys.Where(k => k.Equals("vlasnikId", StringComparison.OrdinalIgnoreCase)).ToList())
                updates.Remove(key);

            var result = await _resourceService.PatchAsync(id, updates);
            return result ? NoContent() : StatusCode(500);
        }

        [HttpDelete("{id:length(24)}")]
        public async Task<IActionResult> Delete(string id)
        {
            var existing = await _resourceService.GetByIdAsync(id);
            if (existing != null && !User.IsSelf(existing.VlasnikId))
                return Access.Forbidden();
            var success = await _resourceService.DeleteAsync(id);
            return success ? NoContent() : NotFound();
        }
    }
}