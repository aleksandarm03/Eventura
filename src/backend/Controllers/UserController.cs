using Microsoft.AspNetCore.Mvc;
using Eventura.API.Services;
using Eventura.API.DTOs;
using Eventura.API.Models;
using Microsoft.AspNetCore.Authorization;
using MongoDB.Driver;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace Eventura.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly UserService _userService;
        private readonly TransactionService _transactionService;
        private readonly TicketService _ticketService;
        private readonly CartService _cartService;
        private readonly GmailService _gmailService;
        private readonly IConfiguration _configuration;
        private readonly EventService _eventService;
        private readonly ResourceService _resourceService;

        public UserController(UserService userService, TransactionService transactionService, TicketService ticketService, CartService cartService, GmailService gmailService, IConfiguration configuration, EventService eventService, ResourceService resourceService)
        {
            _userService = userService;
            _transactionService = transactionService;
            _ticketService = ticketService;
            _cartService = cartService;
            _gmailService = gmailService;
            _configuration = configuration;
            _eventService = eventService;
            _resourceService = resourceService;
        }

        // ===== Favorites endpoints =====
        [HttpGet("me/favorites")]
        [Authorize]
        public async Task<IActionResult> GetMyFavorites()
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized(new { message = "Nema korisnika u tokenu." });

            var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
            var users = database.GetCollection<User>("Users");
            var user = await users.Find(u => u.Id == userId).FirstOrDefaultAsync();
            if (user == null) return NotFound();

            return Ok(user.FavoriteEventIds ?? new List<string>());
        }

        [HttpPost("me/favorites/{eventId}")]
        [Authorize]
        public async Task<IActionResult> AddFavorite(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId)) return BadRequest(new { message = "eventId je obavezan." });
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized(new { message = "Nema korisnika u tokenu." });

            var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
            var users = database.GetCollection<User>("Users");
            var update = Builders<User>.Update.AddToSet(u => u.FavoriteEventIds, eventId);
            var result = await users.UpdateOneAsync(u => u.Id == userId, update);
            return Ok(new { success = true });
        }

        [HttpDelete("me/favorites/{eventId}")]
        [Authorize]
        public async Task<IActionResult> RemoveFavorite(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId)) return BadRequest(new { message = "eventId je obavezan." });
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized(new { message = "Nema korisnika u tokenu." });

            var database = HttpContext.RequestServices.GetService(typeof(IMongoDatabase)) as IMongoDatabase;
            var users = database.GetCollection<User>("Users");
            var update = Builders<User>.Update.Pull(u => u.FavoriteEventIds, eventId);
            var result = await users.UpdateOneAsync(u => u.Id == userId, update);
            return Ok(new { success = true });
        }
//====================================================================================================================

        [HttpGet]
        public async Task<ActionResult<List<UserDto>>> GetAll() =>
            await _userService.GetAllAsync();

        [HttpGet("{id}")]
        public async Task<ActionResult<UserDto>> Get(string id)
        {
            var user = await _userService.GetByIdAsync(id);
            if (user is null)
                return NotFound();
            return user;
        }

        // [HttpPost]
        // public async Task<IActionResult> Create(UserDto newUser)
        // {
        //     await _userService.CreateAsync(newUser);
        //     return CreatedAtAction(nameof(Get), new { id = newUser.Id }, newUser);
        // } u slucaju da je potrebna post metoda za kreiranje korisnika, trenutno se kreiranje vrsi preko AuthRegister

        // Novi endpoint: Vraća trenutno ulogovanog korisnika iz JWT tokena
        [HttpGet("me")]
        [Authorize]
        public async Task<ActionResult<UserDto>> GetMe()
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

            var user = await _userService.GetByIdAsync(userId);
            if (user is null)
                return NotFound();

            return Ok(user);
        }

        // Endpoint za ažuriranje preferencija trenutnog korisnika
        [HttpPatch("me")]
        [Authorize]
        public async Task<IActionResult> UpdateMe([FromBody] Dictionary<string, object> updates)
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

            var result = await _userService.PatchAsync(userId, updates);
            if (!result)
                return NotFound();

            // Vrati ažuriranog korisnika
            var updatedUser = await _userService.GetByIdAsync(userId);
            return Ok(updatedUser);
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, UserDto updatedUser)
        {
            var existing = await _userService.GetByIdAsync(id);
            if (existing is null)
                return NotFound();

            updatedUser.Id = id;
            await _userService.UpdateAsync(id, updatedUser);
            return NoContent();
        }

        // Endpoint za dohvatanje rezervisanih resursa trenutnog korisnika
        [HttpGet("reserved-resources")]
        [Authorize]
        public async Task<ActionResult<List<object>>> GetReservedResources()
        {
            try
            {
                var userId = User.FindFirst("id")?.Value;
                if (string.IsNullOrEmpty(userId))
                    return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

                var user = await _userService.GetByIdAsync(userId);
                if (user is null)
                    return NotFound();

                if (user.RezervisaniResursi == null || !user.RezervisaniResursi.Any())
                    return Ok(new List<object>());

                // Dohvati informacije o događajima za svaki rezervisan resurs
                var reservedResourcesWithEventInfo = new List<object>();
                
                foreach (var rezervisanResurs in user.RezervisaniResursi)
                {
                    try
                    {
                        // Dohvati informacije o događaju
                        var eventData = await _eventService.GetByIdAsync(rezervisanResurs.EventId);
                        
                        // Dohvati informacije o resursu
                        var resourceData = await _resourceService.GetByIdAsync(rezervisanResurs.ResursId);
                        
                        var resourceInfo = new
                        {
                            id = rezervisanResurs.ResursId,
                            eventId = rezervisanResurs.EventId,
                            nazivResursa = resourceData?.Naziv ?? "Nepoznat resurs",
                            nazivDogadjaja = eventData?.Naziv ?? "Nepoznat događaj",
                            datumOd = eventData?.DatumOd,
                            datumDo = eventData?.DatumDo,
                            datumEventa = eventData?.DatumOd,
                            datumRezervacije = rezervisanResurs.DatumRezervacije,
                            cena = rezervisanResurs.Cena,
                            kolicina = rezervisanResurs.Kolicina,
                            kategorija = resourceData?.Kategorija ?? "Nepoznata kategorija"
                        };
                        
                        reservedResourcesWithEventInfo.Add(resourceInfo);
                    }
                    catch (Exception ex)
                    {
                        // Ako ne možemo da dohvatimo informacije o događaju ili resursu, dodaj osnovne informacije
                        var resourceInfo = new
                        {
                            id = rezervisanResurs.ResursId,
                            eventId = rezervisanResurs.EventId,
                            nazivResursa = "Nepoznat resurs",
                            nazivDogadjaja = "Nepoznat događaj",
                            datumOd = (DateTime?)null,
                            datumDo = (DateTime?)null,
                            datumEventa = (DateTime?)null,
                            datumRezervacije = rezervisanResurs.DatumRezervacije,
                            cena = rezervisanResurs.Cena,
                            kolicina = rezervisanResurs.Kolicina,
                            kategorija = "Nepoznata kategorija"
                        };
                        
                        reservedResourcesWithEventInfo.Add(resourceInfo);
                    }
                }

                return Ok(reservedResourcesWithEventInfo);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Greška pri dohvatanju rezervisanih resursa: {ex.Message}");
                return StatusCode(500, "Greška pri dohvatanju rezervisanih resursa");
            }
        }

        [HttpPatch("{id}")]
        public async Task<IActionResult> Patch(string id, [FromBody] Dictionary<string, object> updates)
        {
            var result = await _userService.PatchAsync(id, updates);
            if (!result)
                return NotFound();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var existing = await _userService.GetByIdAsync(id);
            if (existing is null)
                return NotFound();

            await _userService.DeleteAsync(id);
            return NoContent();
        }

        [HttpPost("{userId}/prijavi-na-dogadjaj/{eventId}")]
        public async Task<IActionResult> PrijaviNaDogadjaj(string userId, string eventId, [FromBody] SelectedResourcesRequest? request = null)
        {
            var success = await _userService.PrijaviDobavljacaNaDogadjaj(userId, eventId, request?.SelectedResources);
            if (!success)
                return BadRequest(new { message = "Dobavljač je već prijavljen ili nije validan." });
            return Ok(new { message = "Uspešno ste se prijavili na događaj." });
        }

        [HttpPost("{userId}/prijavi-na-dan/{eventId}/{danIndex}")]
        public async Task<IActionResult> PrijaviNaDan(string userId, string eventId, int danIndex, [FromBody] SelectedResourcesRequest? request = null)
        {
            var success = await _userService.PrijaviDobavljacaNaDan(userId, eventId, danIndex, request?.SelectedResources);
            if (!success)
                return BadRequest(new { message = "Dobavljač je već prijavljen za taj dan ili nije validan." });
            return Ok(new { message = "Uspešno ste se prijavili na dan događaja." });
        }

        [HttpPost("{userId}/otkazi-prijavu/{eventId}")]
        public async Task<IActionResult> OtkaziPrijavu(string userId, string eventId)
        {
            var success = await _userService.OtkaziPrijavuNaDogadjaj(userId, eventId);
            if (!success)
                return BadRequest(new { message = "Greška pri otkazivanju prijave." });
            return Ok(new { message = "Uspešno ste otkazali prijavu na događaj." });
        }

        [HttpPost("{userId}/otkazi-prijavu-na-dan/{eventId}/{danIndex}")]
        public async Task<IActionResult> OtkaziPrijavuNaDan(string userId, string eventId, int danIndex)
        {
            var success = await _userService.OtkaziPrijavuNaDan(userId, eventId, danIndex);
            if (!success)
                return BadRequest(new { message = "Greška pri otkazivanju prijave za dan." });
            return Ok(new { message = "Uspešno ste otkazali prijavu za dan." });
        }

        [HttpGet("active-suppliers")]
        public async Task<IActionResult> GetActiveSuppliers()
        {
            var activeSuppliers = await _userService.GetActiveSuppliersAsync();
            return Ok(activeSuppliers);
        }

        [HttpGet("active-suppliers/{eventId}")]
        public async Task<IActionResult> GetActiveSuppliersForEvent(string eventId)
        {
            var activeSuppliers = await _userService.GetActiveSuppliersForEventAsync(eventId);
            return Ok(activeSuppliers);
        }

        [HttpGet("{userId}/resource-types")]
        public async Task<IActionResult> GetResourceTypesForUser(string userId)
        {
            var types = await _userService.GetResourceTypesForUserAsync(userId);
            return Ok(types);
        }

        [HttpPost("add-balance")]
        [Authorize]
        public async Task<IActionResult> AddBalance([FromBody] AddBalanceRequest request)
        {
            var userId = User.FindFirst("id")?.Value;
            
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });
            
            if (request == null)
                return BadRequest(new { message = "Request body je null." });
                
            var success = await _userService.AddBalanceAsync(userId, request.Amount);
            if (!success) return BadRequest(new { message = "Neispravan iznos ili korisnik ne postoji." });
            return Ok(new { message = "Balans uspešno dopunjen." });
        }

        [HttpPost("pay")]
        [Authorize]
        public async Task<IActionResult> Pay([FromBody] PayRequest request)
        {
            var userId = User.FindFirst("id")?.Value;
            
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });
            
            if (request == null)
                return BadRequest(new { message = "Request body je null." });
                
            var success = await _userService.PayWithBalanceAsync(userId, request.Amount);
            if (!success) return BadRequest(new { message = "Nedovoljno sredstava ili neispravan iznos." });
            
            // Nakon uspešnog plaćanja, kreiraj karte iz korpe i rezervacije resursa
            try
            {
                var ticketIds = new List<string>();
                var resourceReservationIds = new List<string>();
                
                // Uzmi sadržaj korpe
                var cartItems = await _cartService.GetCartItemsAsync(userId);
                
                if (cartItems != null && cartItems.Count > 0)
                {
                    // Kreiraj request za kreiranje karata
                    var createTicketsRequest = new CreateTicketsRequest
                    {
                        UserId = userId,
                        TotalAmount = request.Amount,
                        AppliedPromoCodes = request.AppliedPromoCodes,
                        CartItems = cartItems.Select(item => new CartItemDto
                        {
                            EventId = item.EventId,
                            TipKarte = item.TipKarte,
                            Kolicina = item.Kolicina,
                            Cena = item.Cena,
                            // Dodaj nova polja za tip karte
                            TicketCategory = item.TicketCategory,
                            Dan = item.Dan,
                            Datum = item.Datum
                        }).ToList()
                    };

                    // Kreiraj karte
                    ticketIds = await _ticketService.CreateTicketsFromCartAsync(createTicketsRequest);
                    
                    // Očisti korpu
                    var clearResult = await _cartService.ClearCartAsync(userId);
                }

                // Kreiraj rezervacije resursa
                if (request.ResourceReservations != null && request.ResourceReservations.Count > 0)
                {
                    var resourceReservationService = HttpContext.RequestServices.GetService(typeof(ResourceReservationService)) as ResourceReservationService;
                    if (resourceReservationService != null)
                    {
                        foreach (var reservationRequest in request.ResourceReservations)
                        {
                            var createReservationRequest = new CreateResourceReservationRequest
                            {
                                EventId = reservationRequest.EventId,
                                ResourceId = reservationRequest.ResourceId,
                                DayIndex = reservationRequest.DayIndex,
                                Quantity = reservationRequest.Quantity
                            };

                            var reservationResult = await resourceReservationService.CreateReservationAsync(userId, createReservationRequest);
                            if (reservationResult.Success && reservationResult.Reservation != null)
                            {
                                resourceReservationIds.Add(reservationResult.Reservation.Id);
                            }
                        }
                    }
                }
                
                return Ok(new { 
                    message = "Plaćanje uspešno.", 
                    ticketIds = ticketIds,
                    ticketsCreated = ticketIds?.Count ?? 0,
                    resourceReservationIds = resourceReservationIds,
                    resourceReservationsCreated = resourceReservationIds?.Count ?? 0
                });
            }
            catch (Exception ex)
            {
                return Ok(new { message = "Plaćanje uspešno, ali greška pri kreiranju karata ili rezervacija." });
            }
        }

        [HttpGet("transactions")]
        [Authorize]
        public async Task<IActionResult> GetTransactions()
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });
            var list = await _userService.GetTransactionsForUserAsync(userId);
            return Ok(list);
        }

        [HttpDelete("{userId}/resource/{resourceId}")]
        public async Task<IActionResult> DeleteResourceFromUser(string userId, string resourceId)
        {
            var user = await _userService.GetByIdAsync(userId);
            if (user == null)
                return NotFound();
            var updated = await _userService.RemoveResourceFromUserAsync(userId, resourceId);
            if (!updated)
                return NotFound();
            return NoContent();
        }


        [HttpDelete("{supplierId}/remove-event/{eventId}")]
        public async Task<IActionResult> RemoveEventFromSupplier(string supplierId, string eventId)
        {
            var success = await _userService.RemoveEventFromSupplierAsync(supplierId, eventId);
            if (!success)
                return BadRequest(new { message = "Greška pri uklanjanju događaja sa dobavljača" });
            return Ok(new { message = "Uspešno uklonjen događaj sa dobavljača" });
        }

        [HttpPost("request-email-change")]
        [Authorize]
        public async Task<IActionResult> RequestEmailChange([FromBody] ChangeEmailRequest request)
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

            if (request == null || string.IsNullOrWhiteSpace(request.NewEmail))
                return BadRequest(new { message = "Novi email je obavezan." });

            var success = await _userService.RequestEmailChangeAsync(userId, request.NewEmail);
            if (!success)
                return BadRequest(new { message = "Neuspešan zahtev za promenu email-a. Proverite da li je email validan/zauzet ili pokušajte kasnije." });

            return Ok(new { message = "Poslali smo potvrdu na vašu TRENUTNU email adresu. Proverite inbox." });
        }

        [HttpPost("confirm-email-change")]
        public async Task<IActionResult> ConfirmEmailChange([FromBody] ConfirmEmailChangeRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Token))
                return BadRequest(new { message = "Token je obavezan." });

            var success = await _userService.ConfirmEmailChangeAsync(request.Token);
            if (!success)
                return BadRequest(new { message = "Nevažeći ili istekli token, ili je email već zauzet." });

            return Ok(new { message = "Email adresa je uspešno promenjena." });
        }

        [HttpPost("request-deactivation")]
        [Authorize]
        public async Task<IActionResult> RequestDeactivation()
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

            var user = await _userService.GetByIdAsync(userId);
            if (user == null)
                return NotFound(new { message = "Korisnik nije pronađen." });

            try
            {
                // Generiši JWT token za deaktivaciju koji sadrži userId i vreme isteka
                var deactivationToken = GenerateDeactivationToken(userId, user.Email);
                
                // Pošalji email sa linkom za deaktivaciju
                var baseUrl = _configuration["AppSettings:BaseUrlFrontend"] ?? "http://localhost:3000";
                var deactivationUrl = $"{baseUrl}/deactivate-account?token={deactivationToken}";

                await _gmailService.SendDeactivationEmailAsync(user.Email, $"{user.Ime} {user.Prezime}", deactivationUrl);

                return Ok(new { message = "Email za deaktivaciju naloga je poslat na vašu email adresu." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Greška pri slanju email-a za deaktivaciju. Pokušajte ponovo." });
            }
        }

        private string GenerateDeactivationToken(string userId, string email)
        {
            var jwtKey = _configuration["Jwt:Key"];
            var jwtIssuer = _configuration["Jwt:Issuer"];

            var claims = new List<Claim>
            {
                new Claim("userId", userId),
                new Claim("email", email),
                new Claim("type", "deactivation"),
                new Claim("exp", DateTimeOffset.UtcNow.AddHours(24).ToUnixTimeSeconds().ToString())
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtIssuer,
                claims: claims,
                expires: DateTime.UtcNow.AddHours(24),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        [HttpPost("deactivate-account")]
        public async Task<IActionResult> DeactivateAccount([FromBody] DeactivationRequest request)
        {
            if (string.IsNullOrEmpty(request.Token))
                return BadRequest(new { message = "Token za deaktivaciju je obavezan." });

            try
            {
                // Dekodiraj JWT token
                var tokenHandler = new JwtSecurityTokenHandler();
                var jwtKey = _configuration["Jwt:Key"];
                var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));

                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = key,
                    ValidateIssuer = true,
                    ValidIssuer = _configuration["Jwt:Issuer"],
                    ValidateAudience = true,
                    ValidAudience = _configuration["Jwt:Issuer"],
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero
                };

                var principal = tokenHandler.ValidateToken(request.Token, validationParameters, out var validatedToken);
                var jwtToken = validatedToken as JwtSecurityToken;

                // Proveri da li je token za deaktivaciju
                var tokenType = principal.FindFirst("type")?.Value;
                if (tokenType != "deactivation")
                    return BadRequest(new { message = "Nevažeći token za deaktivaciju." });

                // Uzmi userId iz tokena
                var userId = principal.FindFirst("userId")?.Value;
                if (string.IsNullOrEmpty(userId))
                    return BadRequest(new { message = "Nevažeći token za deaktivaciju." });

                // Obriši korisnika
                var success = await _userService.DeleteUserAsync(userId);
                if (!success)
                    return BadRequest(new { message = "Greška pri deaktivaciji naloga." });

                return Ok(new { message = "Vaš nalog je uspešno deaktiviran." });
            }
            catch (SecurityTokenExpiredException)
            {
                return BadRequest(new { message = "Token za deaktivaciju je istekao." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = "Nevažeći token za deaktivaciju." });
            }
        }

        [HttpPost("change-email-direct")]
        [Authorize]
        public async Task<IActionResult> ChangeEmailDirect([FromBody] ChangeEmailRequest request)
        {
            var userId = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "Nije moguće pronaći korisnika iz tokena." });

            if (request == null || string.IsNullOrWhiteSpace(request.NewEmail))
                return BadRequest(new { message = "Novi email je obavezan." });

            var success = await _userService.ChangeEmailDirectlyAsync(userId, request.NewEmail);
            if (!success)
                return BadRequest(new { message = "Neuspešna promena email-a. Proverite da li je email validan ili već zauzet." });

            return Ok(new { message = "Email je uspešno promenjen. Poslali smo obaveštenje na vašu staru email adresu." });
        }

        [HttpPost("revert-email")]
        public async Task<IActionResult> RevertEmail([FromQuery] string token, [FromQuery] string oldEmail, [FromQuery] string userId)
        {
            if (string.IsNullOrEmpty(token) || string.IsNullOrEmpty(oldEmail) || string.IsNullOrEmpty(userId))
                return BadRequest(new { message = "Svi parametri su obavezni." });

            var success = await _userService.RevertEmailAsync(token, oldEmail, userId);
            if (!success)
                return BadRequest(new { message = "Nevažeći token ili greška pri vraćanju email-a." });

            return Ok(new { message = "Email je uspešno vraćen na staru adresu." });
        }
    }

    public class DeactivationRequest
    {
        public string Token { get; set; }
    }
}
