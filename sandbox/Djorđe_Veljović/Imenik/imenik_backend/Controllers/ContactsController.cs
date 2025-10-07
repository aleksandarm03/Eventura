using imenik_backend.Models;
using imenik_backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace imenik_backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ContactsController : ControllerBase
    {
        private readonly ContactService _contactService;

        public ContactsController(ContactService contactService)
        {
            _contactService = contactService;
        }

        [HttpGet]
        public async Task<List<Contact>> Get() =>
            await _contactService.GetAsync();

        [HttpGet("{id:length(24)}")]
        public async Task<ActionResult<Contact>> Get(string id)
        {
            var contact = await _contactService.GetAsync(id);

            if (contact == null)
            {
                return NotFound();
            }

            return contact;
        }

        [HttpPost]
        public async Task<IActionResult> Post(Contact newContact)
        {
            await _contactService.CreateAsync(newContact);
            return CreatedAtAction(nameof(Get), new { id = newContact.Id }, newContact);
        }

        [HttpPut("{id:length(24)}")]
        public async Task<IActionResult> Update(string id, Contact updatedContact)
        {
            var contact = await _contactService.GetAsync(id);

            if (contact == null)
            {
                return NotFound();
            }

            updatedContact.Id = contact.Id;

            await _contactService.UpdateAsync(id, updatedContact);

            return NoContent();
        }

        [HttpDelete("{id:length(24)}")]
        public async Task<IActionResult> Delete(string id)
        {
            var contact = await _contactService.GetAsync(id);

            if (contact == null)
            {
                return NotFound();
            }

            await _contactService.RemoveAsync(id);

            return NoContent();
        }
    }
}
