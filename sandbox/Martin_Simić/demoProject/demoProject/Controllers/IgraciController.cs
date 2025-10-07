using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

using Microsoft.AspNetCore.Mvc;
using demoProject.Models;
using demoProject.Services;

namespace demoProject.Controllers
{
    [ApiController]
    [Route("api/[controller]")]


    public class IgraciController : ControllerBase
    {
        private readonly IgraciService _igraciService;

        public IgraciController()
        {
            _igraciService = new IgraciService();
        }

        [HttpGet]
        public ActionResult<List<Igrac>> Get() =>
            _igraciService.Get();


        [HttpGet("{id}")]
        public ActionResult<Igrac> Get(string id)
        {
            var igrac = _igraciService.Get(id);
            if (igrac == null)
                return NotFound();
            return igrac;

        }


        [HttpPost]
        public ActionResult<Igrac> Create(Igrac i)
        {
            _igraciService.Create(i);
            return CreatedAtAction(nameof(Get), new { id = i.ID }, i);
        }


        [HttpPut("{id}")]
        public IActionResult Upadate(string id, Igrac noviIgrac)
        {
            var igrac = _igraciService.Get(id);
            if (igrac == null)
                return NotFound();

            noviIgrac.ID = id;
            _igraciService.Update(id, noviIgrac);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public IActionResult Delete(string id)
        {
            var igrac = _igraciService.Get(id);
            if (igrac == null)
                return NotFound();

            _igraciService.Remove(id);
            return NoContent();
        }

    }
}