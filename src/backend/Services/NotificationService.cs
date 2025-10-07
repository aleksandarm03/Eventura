using MongoDB.Driver;
using Eventura.API.Models;
using Eventura.API.DTOs;
using Eventura.API.Enums;
using MongoDB.Bson;

namespace Eventura.API.Services
{
    public class NotificationService
    {
        private readonly IMongoCollection<Notification> _notificationsCollection;
        private readonly ITimeService _timeService;
        private readonly SignalRNotificationService _signalRNotificationService;

        public NotificationService(IMongoDatabase database, ITimeService timeService, SignalRNotificationService signalRNotificationService)
        {
            _notificationsCollection = database.GetCollection<Notification>("Notifications");
            _timeService = timeService;
            _signalRNotificationService = signalRNotificationService;
        }

        public async Task<List<NotificationDto>> GetAllAsync()
        {
            var notifications = await _notificationsCollection.Find(_ => true).ToListAsync();
            return notifications.Select(n => new NotificationDto
            {
                Id = n.Id,
                EventId = n.EventId,
                Naziv = n.Naziv,
                Tip = n.Tip,
                Tekst = n.Tekst,
                DatumSlanja = n.DatumSlanja,
                ReadCount = n.ReadCount
            }).ToList();
        }

        public async Task<NotificationDto?> GetByIdAsync(string id)
        {
            var notification = await _notificationsCollection.Find(n => n.Id == id).FirstOrDefaultAsync();
            if (notification == null) return null;

            return new NotificationDto
            {
                Id = notification.Id,
                EventId = notification.EventId,
                Naziv = notification.Naziv,
                Tip = notification.Tip,
                Tekst = notification.Tekst,
                DatumSlanja = notification.DatumSlanja,
                ReadCount = notification.ReadCount
            };
        }

        public async Task<List<NotificationDto>> GetByEventIdAsync(string eventId)
        {
            var notifications = await _notificationsCollection.Find(n => n.EventId == eventId && n.Tip != NotificationType.TICKET_CONFIRMATION).ToListAsync();
            return notifications.Select(n => new NotificationDto
            {
                Id = n.Id,
                EventId = n.EventId,
                Naziv = n.Naziv,
                Tip = n.Tip,
                Tekst = n.Tekst,
                DatumSlanja = n.DatumSlanja,
                ReadCount = n.ReadCount
            }).ToList();
        }

        public async Task CreateAsync(NotificationDto notificationDto)
        {
            // Ako nije potvrda kupovine, ubaci naziv eventa u naslov i prvi red poruke
            string finalNaziv = notificationDto.Naziv;
            string finalTekst = notificationDto.Tekst;

            if (notificationDto.Tip != NotificationType.TICKET_CONFIRMATION && !string.IsNullOrWhiteSpace(notificationDto.EventId))
            {
                var database = _notificationsCollection.Database;
                var eventsCollection = database.GetCollection<Event>("Events");
                var ev = await eventsCollection.Find(e => e.Id == notificationDto.EventId).FirstOrDefaultAsync();
                var eventTitle = ev?.Naziv;

                if (!string.IsNullOrWhiteSpace(eventTitle))
                {
                    // Naziv događaja u naslovu
                    finalNaziv = $"{eventTitle} - {notificationDto.Naziv}";
                    finalTekst = notificationDto.Tekst;
                }
            }

            var notification = new Notification
            {
                EventId = notificationDto.EventId,
                Naziv = finalNaziv,
                Tip = notificationDto.Tip,
                Tekst = finalTekst,
                DatumSlanja = _timeService.ToUtc(DateTime.UtcNow),
                ReadCount = 0 // Inicijalno 0 pročitanih
            };

            await _notificationsCollection.InsertOneAsync(notification);

            // Dodaj notifikaciju u Event kolekciju samo ako nije potvrda kupovine karte
            if (notificationDto.Tip != NotificationType.TICKET_CONFIRMATION)
            {
                var database = _notificationsCollection.Database;
                var eventsCollection = database.GetCollection<Event>("Events");

                var updateDefinition = Builders<Event>.Update.Push(e => e.Obavestenja, notification.Id);
                await eventsCollection.UpdateOneAsync(e => e.Id == notificationDto.EventId, updateDefinition);
            }

            //Automatsko slanje SignalR notifikacija svim korisnicima koji su kupili karte za ovaj događaj
            try
            {
                await SendSignalRNotificationToEventUsersAsync(notification);
            }
            catch (Exception ex)
            {
                // Loguj grešku, ali ne prekini kreiranje notifikacije
                Console.WriteLine($"Greška pri slanju SignalR notifikacije: {ex.Message}");
            }
        }

        //Slanje SignalR notifikacija svim korisnicima koji su kupili karte za događaj
        private async Task SendSignalRNotificationToEventUsersAsync(Notification notification)
        {
            var database = _notificationsCollection.Database;
            var ticketsCollection = database.GetCollection<Ticket>("Tickets");

            // Pronađi sve karte za ovaj događaj
            var tickets = await ticketsCollection
                .Find(t => t.EventId == notification.EventId && t.Aktivna)
                .ToListAsync();

            if (!tickets.Any())
            {
                Console.WriteLine($"Nema aktivnih karata za događaj {notification.EventId}");
                return;
            }

            // Za potvrde kupovine karata, pošalji samo korisniku koji je kupio kartu
            if (notification.Tip == NotificationType.TICKET_CONFIRMATION)
            {
                var userNotification = notification.UserNotifications?.FirstOrDefault();
                if (userNotification != null)
                {
                    Console.WriteLine($"Slanje SignalR potvrde kupovine karte ka korisniku {userNotification.UserId}");
                    
                    await _signalRNotificationService.SendNotificationToUserAsync(
                        userNotification.UserId,
                        notification.Naziv,
                        notification.Tekst,
                        new 
                        { 
                            eventId = notification.EventId, 
                            notificationId = notification.Id,
                            notificationType = notification.Tip.ToString(),
                            timestamp = notification.DatumSlanja
                        }
                    );
                    
                    Console.WriteLine($"SignalR potvrda kupovine karte uspešno poslata ka korisniku {userNotification.UserId}");
                }
            }
            else
            {
                // Za ostale notifikacije, pošalji svim korisnicima koji imaju karte
                var userIds = tickets
                    .Select(t => t.KupacId.ToString())
                    .Distinct()
                    .ToList();

                Console.WriteLine($"Slanje SignalR notifikacije {notification.Id} ka {userIds.Count} korisnika");

                await _signalRNotificationService.SendNotificationToUsersAsync(
                    userIds,
                    notification.Naziv,
                    notification.Tekst,
                    new 
                    { 
                        eventId = notification.EventId, 
                        notificationId = notification.Id,
                        notificationType = notification.Tip.ToString(),
                        timestamp = notification.DatumSlanja
                    }
                );

                Console.WriteLine($"SignalR notifikacija uspešno poslata ka {userIds.Count} korisnika");
            }
        }

        public async Task<bool> UpdateAsync(string id, NotificationDto notificationDto)
        {
            var updateDefinition = Builders<Notification>.Update
                .Set(n => n.Naziv, notificationDto.Naziv)
                .Set(n => n.Tip, notificationDto.Tip)
                .Set(n => n.Tekst, notificationDto.Tekst);

            var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == id, updateDefinition);
            return result.MatchedCount > 0;
        }

        public async Task<bool> PartialUpdateAsync(string id, Dictionary<string, object> updates)
        {
            try
            {
                var updateDefinition = Builders<Notification>.Update;
                var updateOperations = new List<UpdateDefinition<Notification>>();

                foreach (var update in updates)
                {
                    switch (update.Key.ToLower())
                    {
                        case "naziv":
                            updateOperations.Add(updateDefinition.Set("Naziv", update.Value.ToString()));
                            break;
                        case "tip":
                            if (update.Value is NotificationType tip)
                                updateOperations.Add(updateDefinition.Set("Tip", tip));
                            else if (Enum.TryParse<NotificationType>(update.Value.ToString(), out var parsedTip))
                                updateOperations.Add(updateDefinition.Set("Tip", parsedTip));
                            break;
                        case "tekst":
                            updateOperations.Add(updateDefinition.Set("Tekst", update.Value.ToString()));
                            break;
                    }
                }

                if (updateOperations.Any())
                {
                    updateOperations.Add(updateDefinition.Set("DatumSlanja", _timeService.ToUtc(DateTime.UtcNow)));
                }

                if (updateOperations.Any())
                {
                    var combinedUpdate = updateDefinition.Combine(updateOperations);
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == id, combinedUpdate);

                    return result.MatchedCount > 0;
                }

                return false;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in PartialUpdateAsync: {ex.Message}");
                return false;
            }
        }

        public async Task<bool> DeleteAsync(string id)
        {
            var notification = await _notificationsCollection.Find(n => n.Id == id).FirstOrDefaultAsync();
            if (notification == null)
                return false;

            var result = await _notificationsCollection.DeleteOneAsync(n => n.Id == id);

            if (result.DeletedCount > 0 && notification.Tip != NotificationType.TICKET_CONFIRMATION)
            {
                var database = _notificationsCollection.Database;
                var eventsCollection = database.GetCollection<Event>("Events");

                var updateDefinition = Builders<Event>.Update.Pull(e => e.Obavestenja, id);
                await eventsCollection.UpdateOneAsync(e => e.Id == notification.EventId, updateDefinition);
            }

            return result.DeletedCount > 0;
        }

        public async Task<List<UserNotificationDto>> GetNotificationsForUserTickets(string userId)
        {
            var userObjectId = ObjectId.Parse(userId);

            var database = _notificationsCollection.Database;
            var ticketsCollection = database.GetCollection<Ticket>("Tickets");

            var eventIds = await ticketsCollection
                .Find(t => t.KupacId == userObjectId)
                .Project(t => t.EventId)
                .ToListAsync();

            Console.WriteLine($"Broj eventId-jeva za korisnika {userId}: {eventIds.Count}");

            if (!eventIds.Any())
            {
                Console.WriteLine($"Korisnik {userId} nema kupljene karte, nema notifikacija.");
                return new List<UserNotificationDto>();
            }

            var notifications = await _notificationsCollection
                .Find(n => eventIds.Contains(n.EventId) || n.Tip == NotificationType.TICKET_CONFIRMATION) // Uključi i potvrde kupovine karata
                .SortByDescending(n => n.DatumSlanja)
                .ToListAsync();

            Console.WriteLine($"Broj notifikacija za korisnika {userId}: {notifications.Count}");

            var result = notifications
                .Where(n => n.Tip != NotificationType.TICKET_CONFIRMATION || n.UserNotifications?.Any(un => un.UserId == userId) == true) // Potvrde kupovine karata samo za korisnika koji ih je dobio
                .Select(n =>
                {
                    // Pronađi UserNotification za ovog korisnika
                    var userNotification = n.UserNotifications?.FirstOrDefault(un => un.UserId == userId);
                    
                    // Ako ne postoji UserNotification za korisnika, kreiraj default
                    if (userNotification == null)
                    {
                        userNotification = new UserNotification
                        {
                            UserId = userId,
                            IsRead = false,
                            IsDeleted = false,
                            ReadAt = null
                        };
                    }

                    return new UserNotificationDto
                    {
                        Id = n.Id,
                        EventId = n.EventId,
                        Naziv = n.Naziv,
                        Tekst = n.Tekst,
                        DatumSlanja = n.DatumSlanja,
                        Tip = n.Tip,
                        IsRead = userNotification.IsRead,
                        IsDeleted = userNotification.IsDeleted,
                        ReadAt = userNotification.ReadAt,
                        ReadCount = n.ReadCount
                    };
                })
                .Where(n => !n.IsDeleted) // Filtriraj obrisane notifikacije
                .ToList();

            return result;
        }

        // Nova metoda za označavanje notifikacije kao pročitanu
        public async Task<bool> MarkNotificationAsReadAsync(string notificationId, string userId)
        {
            try
            {
                Console.WriteLine($"Marking notification {notificationId} as read for user {userId}");
                
                var notification = await _notificationsCollection.Find(n => n.Id == notificationId).FirstOrDefaultAsync();
                if (notification == null)
                {
                    Console.WriteLine($"Notification {notificationId} not found");
                    return false;
                }

                Console.WriteLine($"Found notification: {notification.Id}, UserNotifications count: {notification.UserNotifications?.Count ?? 0}");

                // Pronađi postojeći UserNotification ili kreiraj novi
                var userNotification = notification.UserNotifications?.FirstOrDefault(un => un.UserId == userId);
                
                if (userNotification == null)
                {
                    Console.WriteLine($"Creating new UserNotification for user {userId}");
                    userNotification = new UserNotification
                    {
                        UserId = userId,
                        IsRead = true,
                        IsDeleted = false,
                        ReadAt = DateTime.UtcNow
                    };
                    
                    // Dodaj u listu i povećaj ReadCount
                    var updateDefinition = Builders<Notification>.Update
                        .Push(n => n.UserNotifications, userNotification)
                        .Inc(n => n.ReadCount, 1);
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    Console.WriteLine($"Added new UserNotification, ModifiedCount: {result.ModifiedCount}");
                    return result.ModifiedCount > 0;
                }
                else
                {
                    Console.WriteLine($"Updating existing UserNotification for user {userId}, current IsRead: {userNotification.IsRead}");
                    
                    // Ako već nije pročitana, povećaj ReadCount
                    var shouldIncrementReadCount = !userNotification.IsRead;
                    
                    // Kreiraj novi niz sa ažuriranim UserNotification
                    var updatedUserNotifications = notification.UserNotifications.Select(un => 
                        un.UserId == userId 
                            ? new UserNotification 
                            { 
                                UserId = un.UserId, 
                                IsRead = true, 
                                IsDeleted = un.IsDeleted, 
                                ReadAt = DateTime.UtcNow 
                            }
                            : un
                    ).ToList();
                    
                    var updateDefinition = Builders<Notification>.Update
                        .Set(n => n.UserNotifications, updatedUserNotifications);
                    
                    // Povećaj ReadCount samo ako već nije pročitana
                    if (shouldIncrementReadCount)
                    {
                        updateDefinition = updateDefinition.Inc(n => n.ReadCount, 1);
                    }
                    
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    Console.WriteLine($"Updated existing UserNotification, ModifiedCount: {result.ModifiedCount}");
                    return result.ModifiedCount > 0;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error marking notification as read: {ex.Message}");
                return false;
            }
        }

        // Nova metoda za označavanje notifikacije kao obrisanu
        public async Task<bool> MarkNotificationAsDeletedAsync(string notificationId, string userId)
        {
            try
            {
                var notification = await _notificationsCollection.Find(n => n.Id == notificationId).FirstOrDefaultAsync();
                if (notification == null)
                    return false;

                // Pronađi postojeći UserNotification ili kreiraj novi
                var userNotification = notification.UserNotifications?.FirstOrDefault(un => un.UserId == userId);
                
                if (userNotification == null)
                {
                    userNotification = new UserNotification
                    {
                        UserId = userId,
                        IsRead = false,
                        IsDeleted = true,
                        ReadAt = null
                    };
                    
                    // Dodaj u listu
                    var updateDefinition = Builders<Notification>.Update.Push(n => n.UserNotifications, userNotification);
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    return result.ModifiedCount > 0;
                }
                else
                {
                    // Kreiraj novi niz sa ažuriranim UserNotification
                    var updatedUserNotifications = notification.UserNotifications.Select(un => 
                        un.UserId == userId 
                            ? new UserNotification 
                            { 
                                UserId = un.UserId, 
                                IsRead = un.IsRead, 
                                IsDeleted = true, 
                                ReadAt = un.ReadAt 
                            }
                            : un
                    ).ToList();
                    
                    var updateDefinition = Builders<Notification>.Update.Set(n => n.UserNotifications, updatedUserNotifications);
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    return result.ModifiedCount > 0;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error marking notification as deleted: {ex.Message}");
                return false;
            }
        }

        // Nova metoda za označavanje notifikacije kao nepročitanu
        public async Task<bool> MarkNotificationAsUnreadAsync(string notificationId, string userId)
        {
            try
            {
                var notification = await _notificationsCollection.Find(n => n.Id == notificationId).FirstOrDefaultAsync();
                if (notification == null)
                    return false;

                // Pronađi postojeći UserNotification ili kreiraj novi
                var userNotification = notification.UserNotifications?.FirstOrDefault(un => un.UserId == userId);
                
                if (userNotification == null)
                {
                    userNotification = new UserNotification
                    {
                        UserId = userId,
                        IsRead = false,
                        IsDeleted = false,
                        ReadAt = null
                    };
                    
                    // Dodaj u listu (nema smanjenja ReadCount jer nije bio pročitan)
                    var updateDefinition = Builders<Notification>.Update.Push(n => n.UserNotifications, userNotification);
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    return result.ModifiedCount > 0;
                }
                else
                {
                    // Kreiraj novi niz sa ažuriranim UserNotification
                    var wasRead = userNotification.IsRead;
                    var updatedUserNotifications = notification.UserNotifications.Select(un => 
                        un.UserId == userId 
                            ? new UserNotification 
                            { 
                                UserId = un.UserId, 
                                IsRead = false, 
                                IsDeleted = un.IsDeleted, 
                                ReadAt = null 
                            }
                            : un
                    ).ToList();

                    var shouldDecrementReadCount = wasRead && notification.ReadCount > 0;
                    
                    var updateDefinition = Builders<Notification>.Update
                        .Set(n => n.UserNotifications, updatedUserNotifications);
                    
                    if (shouldDecrementReadCount)
                    {
                        updateDefinition = updateDefinition.Inc(n => n.ReadCount, -1);
                    }
                    
                    var result = await _notificationsCollection.UpdateOneAsync(n => n.Id == notificationId, updateDefinition);
                    return result.ModifiedCount > 0;
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error marking notification as unread: {ex.Message}");
                return false;
            }
        }

        // Metoda za čuvanje notifikacije o kupovini karata
        public async Task CreateTicketConfirmationNotificationAsync(string userId, string eventId, string eventTitle, string ticketType, int quantity)
        {
            // Logika za pravilno sklanjanje reči "karta" u zavisnosti od količine
            string kartaText = quantity == 1 ? "kartu" : "karte";
            
            var notification = new Notification
            {
                EventId = eventId, // Zadržavamo EventId za filtriranje
                Naziv = "Potvrda kupovine karte",
                Tip = NotificationType.TICKET_CONFIRMATION, // Poseban tip za potvrde kupovine karata
                Tekst = $"Uspešno ste kupili {quantity} {kartaText} za događaj '{eventTitle}'",
                DatumSlanja = _timeService.ToUtc(DateTime.UtcNow),
                ReadCount = 0, // Inicijalno 0 pročitanih
                UserNotifications = new List<UserNotification>
                {
                    new UserNotification
                    {
                        UserId = userId,
                        IsRead = false,
                        IsDeleted = false,
                        ReadAt = null
                    }
                }
            };

            await _notificationsCollection.InsertOneAsync(notification);
            
            Console.WriteLine($"Notifikacija o kupovini karte sačuvana u bazi za korisnika {userId}");
        }

    }
}
