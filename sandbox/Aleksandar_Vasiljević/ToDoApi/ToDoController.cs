using Microsoft.AspNetCore.Mvc;
using ToDoApi.Models;
using ToDoApi.Services;

namespace ToDoApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ToDoController : ControllerBase
    {
        private readonly ToDoService _toDoService;

        public ToDoController(ToDoService service)
        {
            _toDoService = service;
        }

        [HttpGet]
        public async Task<List<ToDoItem>> Get() =>
            await _toDoService.GetAsync();

        [HttpGet("{id}")]
        public async Task<ActionResult<ToDoItem>> Get(string id)
        {
            var item = await _toDoService.GetAsync(id);
            if (item is null) return NotFound();
            return item;
        }

        [HttpPost]
        public async Task<IActionResult> Post(ToDoItem item)
        {
            await _toDoService.CreateAsync(item);
            return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Put(string id, ToDoItem updatedItem)
        {
            var item = await _toDoService.GetAsync(id);
            if (item is null) return NotFound();

            updatedItem.Id = item.Id;
            await _toDoService.UpdateAsync(id, updatedItem);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var item = await _toDoService.GetAsync(id);
            if (item is null) return NotFound();

            await _toDoService.DeleteAsync(id);
            return NoContent();
        }
    }
}
