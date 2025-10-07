using BibliotekaAPI.Models;
using BibliotekaAPI.Services;
using Microsoft.AspNetCore.Mvc;

namespace BibliotekaAPI.Controllers;

[ApiController]
[Route("api/[controller]")]

public class KnjigaController : ControllerBase
{
    private readonly KnjigeService _knjigeService;

    public KnjigaController(KnjigeService knjigeService) =>
        _knjigeService = knjigeService;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        try
        {
            var knjige = await _knjigeService.GetAsync();
            return Ok(knjige);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    [HttpGet("{id:length(24)}")]
    public async Task<ActionResult<Knjiga>> Get(string id)
    {
        var knjiga = await _knjigeService.GetAsync(id);

        return knjiga is null ? NotFound() : knjiga;
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] Knjiga novaKnjiga)
    {
        try
        {
            await _knjigeService.CreateAsync(novaKnjiga);
            return CreatedAtAction(nameof(Get), new { id = novaKnjiga.Id }, novaKnjiga);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Internal server error: {ex.Message}");
        }
    }

    [HttpPut("{id:length(24)}")]
    public async Task<IActionResult> Put(string id, Knjiga izmenjenaKnjiga)
    {
        var knjiga = await _knjigeService.GetAsync(id);

        if (knjiga is null)
        {
            return NotFound();
        }

        izmenjenaKnjiga.Id = knjiga.Id;

        await _knjigeService.UpdateAsync(id, izmenjenaKnjiga);

        return NoContent();
    }

    [HttpDelete("{id:length(24)}")]
    public async Task<IActionResult> Delete(string id)
    {
        var knjiga = await _knjigeService.GetAsync(id);

        if (knjiga is null)
        {
            return NotFound();
        }

        await _knjigeService.DeleteAsync(id);

        return NoContent();
    }
}