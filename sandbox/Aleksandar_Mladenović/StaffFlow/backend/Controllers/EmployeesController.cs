using Demo.Models;
using Demo.Services;
using Microsoft.AspNetCore.Mvc;

namespace Demo.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EmployeesController : ControllerBase
    {
        private readonly EmployeeService _employeeService;

        public EmployeesController(EmployeeService employeeService)
        {
            _employeeService = employeeService;
        }

        [HttpGet]
        public async Task<ActionResult<List<Employee>>> Get() =>
            await _employeeService.GetAsync();

        [HttpGet("{id}")]
        public async Task<ActionResult<Employee>> Get(string id)
        {
            var emp = await _employeeService.GetByIdAsync(id);
            if (emp == null) return NotFound();
            return emp;
        }

        [HttpPost]
        public async Task<ActionResult> Create(Employee emp)
        {
            await _employeeService.CreateAsync(emp);
            return CreatedAtAction(nameof(Get), new { id = emp.Id }, emp);
        }

       

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var emp = await _employeeService.GetByIdAsync(id);
            if (emp == null) return NotFound();

            await _employeeService.DeleteAsync(id);
            return NoContent();
        }


        [HttpPatch("{id}")]
        public async Task<IActionResult> Patch(string id, [FromBody] UpdateEmployeeDto updateDto)
        {
            var emp = await _employeeService.GetByIdAsync(id);
            if (emp == null) return NotFound();

            if (updateDto.FullName != null) emp.FullName = updateDto.FullName;
            if (updateDto.Position != null) emp.Position = updateDto.Position;
            if (updateDto.Email != null) emp.Email = updateDto.Email;
            if (updateDto.Phone != null) emp.Phone = updateDto.Phone;
            if (updateDto.Salary != null) emp.Salary = updateDto.Salary;
            if (updateDto.Date != null) emp.Date = updateDto.Date;

            await _employeeService.UpdateAsync(id, emp);
            return NoContent();
        }

    }
}
