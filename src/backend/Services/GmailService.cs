using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using MimeKit.Text;
using Microsoft.Extensions.Configuration;
using System.Threading.Tasks;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Net;
using System.Text;
using System.IO;
using System.Linq;

namespace Eventura.API.Services
{
    public class GmailService
    {
        private readonly IConfiguration _configuration;
        private readonly string _smtpServer;
        private readonly int _port;
        private readonly string _username;
        private readonly string _password;
        private readonly string _fromEmail;

        public GmailService(IConfiguration configuration)
        {
            _configuration = configuration;
            
            // Čitanje email konfiguracije iz appsettings.json
            _smtpServer = _configuration["EmailSettings:SmtpServer"];
            _port = int.Parse(_configuration["EmailSettings:Port"]);
            _username = _configuration["EmailSettings:Username"];
            _password = _configuration["EmailSettings:Password"];
            _fromEmail = _configuration["EmailSettings:FromEmail"];

            // Validacija da li su sve varijable postavljene
            if (string.IsNullOrEmpty(_smtpServer))
                throw new InvalidOperationException("EmailSettings:SmtpServer configuration is not set");
            if (string.IsNullOrEmpty(_username))
                throw new InvalidOperationException("EmailSettings:Username configuration is not set");
            if (string.IsNullOrEmpty(_password))
                throw new InvalidOperationException("EmailSettings:Password configuration is not set");
            if (string.IsNullOrEmpty(_fromEmail))
                throw new InvalidOperationException("EmailSettings:FromEmail configuration is not set");
        }

        public async Task SendEmailAsync(string subject, string body, string senderName, string senderEmail, string toEmail = null)
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress("Eventura", _fromEmail));
            
            // Ako nije prosleđen toEmail, koristi default email iz konfiguracije
            var recipientEmail = toEmail ?? _fromEmail;
            message.To.Add(new MailboxAddress("Eventura Team", recipientEmail));
            message.Subject = subject;
            
            var htmlBody = GenerateEmailTemplate(senderName, senderEmail, body);
            message.Body = new TextPart(TextFormat.Html)
            {
                Text = htmlBody
            };

            using (var client = new SmtpClient())
            {
                await client.ConnectAsync(_smtpServer, _port, SecureSocketOptions.StartTls);
                await client.AuthenticateAsync(_username, _password);
                await client.SendAsync(message);
                await client.DisconnectAsync(true);
            }
        }

        public async Task SendSimpleEmailAsync(string toEmail, string subject, string htmlBody)
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress("Eventura", _fromEmail));
            message.To.Add(new MailboxAddress("", toEmail));
            message.Subject = subject;
            
            message.Body = new TextPart(TextFormat.Html)
            {
                Text = htmlBody
            };

            using (var client = new SmtpClient())
            {
                await client.ConnectAsync(_smtpServer, _port, SecureSocketOptions.StartTls);
                await client.AuthenticateAsync(_username, _password);
                await client.SendAsync(message);
                await client.DisconnectAsync(true);
            }
        }

        public async Task SendWelcomeEmailAsync(string toEmail, string userName, string userRole = "KORISNIK")
        {
            var subject = "Dobrodošli u Eventura!";
            var htmlBody = GenerateWelcomeEmailTemplate(userName, userRole);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendWelcomeEmailForOrganizerAsync(string toEmail, string userName)
        {
            var subject = "Dobrodošli u Eventura - Organizator!";
            var htmlBody = GenerateWelcomeEmailForOrganizerTemplate(userName);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendWelcomeEmailForSupplierAsync(string toEmail, string userName)
        {
            var subject = "Dobrodošli u Eventura - Dobavljač!";
            var htmlBody = GenerateWelcomeEmailForSupplierTemplate(userName);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendWelcomeEmailForVisitorAsync(string toEmail, string userName)
        {
            var subject = "Dobrodošli u Eventura - Posetilac!";
            var htmlBody = GenerateWelcomeEmailForVisitorTemplate(userName);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendEventConfirmationEmailAsync(string toEmail, string userName, string eventName, string eventDate)
        {
            var subject = $"Potvrda rezervacije za {eventName}";
            var htmlBody = GenerateEventConfirmationTemplate(userName, eventName, eventDate);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendNewEventNotificationAsync(string toEmail, string userName, string eventName, string eventDate, string eventLocation)
        {
            var subject = $"Novi događaj: {eventName}";
            var htmlBody = GenerateNewEventNotificationTemplate(userName, eventName, eventDate, eventLocation);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }



        private string GenerateWelcomeEmailForOrganizerTemplate(string userName)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Dobrodošli u Eventura - Organizator!</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .welcome-text {{
            font-size: 18px;
            margin-bottom: 20px;
            color: #495057;
        }}
        .features {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .feature-item {{
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }}
        .feature-icon {{
            margin-right: 10px;
            font-size: 20px;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🎭 Dobrodošli u Eventura - Organizator!</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🎊
            </div>
            
            <p>Dobrodošli u Eventura kao organizator događaja! Sada možete:</p>
            
            <div class='features'>
                <div class='feature-item'>
                    <span class='feature-icon'>🎪</span>
                    <span>Kreirati i upravljati događajima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📊</span>
                    <span>Pratiti statistike i rezervacije</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>👥</span>
                    <span>Upravljati dobavljačima i resursima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>💰</span>
                    <span>Upravljati cenama i kategorijama</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📱</span>
                    <span>Komunicirati sa posetiocima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📈</span>
                    <span>Analizirati uspešnost događaja</span>
                </div>
            </div>
            
            <p>Vaša organizacija događaja nikad nije bila lakša! 🚀</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateWelcomeEmailForSupplierTemplate(string userName)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Dobrodošli u Eventura - Dobavljač!</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .welcome-text {{
            font-size: 18px;
            margin-bottom: 20px;
            color: #495057;
        }}
        .features {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .feature-item {{
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }}
        .feature-icon {{
            margin-right: 10px;
            font-size: 20px;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🛠️ Dobrodošli u Eventura - Dobavljač!</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🎊
            </div>
            
            <p>Dobrodošli u Eventura kao dobavljač usluga! Sada možete:</p>
            
            <div class='features'>
                <div class='feature-item'>
                    <span class='feature-icon'>📦</span>
                    <span>Dodavati i upravljati resursima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>🎯</span>
                    <span>Prijavljivati se na događaje</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>💼</span>
                    <span>Upravljati svojim uslugama</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📞</span>
                    <span>Komunicirati sa organizatorima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📈</span>
                    <span>Pratiti svoje angažmane</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>⭐</span>
                    <span>Graditi reputaciju</span>
                </div>
            </div>
            
            <p>Vaše usluge su sada dostupne organizatorima događaja! 🚀</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateWelcomeEmailForVisitorTemplate(string userName)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Dobrodošli u Eventura - Posetilac!</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .welcome-text {{
            font-size: 18px;
            margin-bottom: 20px;
            color: #495057;
        }}
        .features {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .feature-item {{
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }}
        .feature-icon {{
            margin-right: 10px;
            font-size: 20px;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🎉 Dobrodošli u Eventura - Posetilac!</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🎊
            </div>
            
            <p>Dobrodošli u Eventura kao posetilac događaja! Sada možete:</p>
            
            <div class='features'>
                <div class='feature-item'>
                    <span class='feature-icon'>🎫</span>
                    <span>Rezervisati karte za događaje</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📅</span>
                    <span>Pratiti svoje rezervacije</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>⭐</span>
                    <span>Ocenjivati događaje</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>🔔</span>
                    <span>Dobijati obaveštenja o novim događajima</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>💳</span>
                    <span>Upravljati svojim balansom</span>
                </div>
                <div class='feature-item'>
                    <span class='feature-icon'>📱</span>
                    <span>Koristiti mobilnu aplikaciju</span>
                </div>
            </div>
            
            <p>Uživajte u sjajnim događajima! 🎊</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateWelcomeEmailTemplate(string userName, string userRole = "KORISNIK")
        {
            // Pozivamo odgovarajući template na osnovu role
            switch (userRole.ToUpper())
            {
                case "ORGANIZATOR":
                    return GenerateWelcomeEmailForOrganizerTemplate(userName);
                case "DOBAVLJAC":
                    return GenerateWelcomeEmailForSupplierTemplate(userName);
                case "KORISNIK":
                default:
                    return GenerateWelcomeEmailForVisitorTemplate(userName);
            }
        }

        private string GenerateNewEventNotificationTemplate(string userName, string eventName, string eventDate, string eventLocation)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Novi događaj</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .notification-box {{
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
        }}
        .event-details {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .detail-row {{
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
        }}
        .detail-label {{
            font-weight: 600;
            color: #495057;
        }}
        .cta-button {{
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 25px;
            margin: 20px 0;
            font-weight: 600;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🎉 Novi događaj!</h1>
        </div>
        
        <div class='content'>
            <div class='notification-box'>
                <h2>Zdravo {userName}!</h2>
                <p>Dodali smo novi događaj koji bi vas mogao zanimati!</p>
            </div>
            
            <div class='event-details'>
                <h3>📋 Detalji događaja:</h3>
                <div class='detail-row'>
                    <span class='detail-label'>Naziv događaja:</span>
                    <span>{eventName}</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Datum:</span>
                    <span>{eventDate}</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Lokacija:</span>
                    <span>{eventLocation}</span>
                </div>
            </div>
            
            <div style='text-align: center;'>
                <a href='#' class='cta-button'>Pogledaj detalje</a>
            </div>
            
            <p>Ne propustite ovaj sjajan događaj! 🎊</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateEventConfirmationTemplate(string userName, string eventName, string eventDate)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Potvrda rezervacije</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .confirmation-box {{
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
        }}
        .event-details {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .detail-row {{
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
        }}
        .detail-label {{
            font-weight: 600;
            color: #495057;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>✅ Potvrda rezervacije</h1>
        </div>
        
        <div class='content'>
            <div class='confirmation-box'>
                <h2>🎉 Uspešno ste rezervisali kartu!</h2>
                <p>Zdravo {userName}, vaša rezervacija je potvrđena.</p>
            </div>
            
            <div class='event-details'>
                <h3>📋 Detalji događaja:</h3>
                <div class='detail-row'>
                    <span class='detail-label'>Naziv događaja:</span>
                    <span>{eventName}</span>
                </div>
                <div class='detail-row'>
                    <span class='detail-label'>Datum:</span>
                    <span>{eventDate}</span>
                </div>
            </div>
            
            <p>Hvala vam što ste izabrali Eventura! Uživajte u događaju! 🎊</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateEmailTemplate(string senderName, string senderEmail, string message)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Nova poruka sa Eventura sajta</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .header p {{
            margin: 10px 0 0 0;
            opacity: 0.9;
            font-size: 16px;
        }}
        .content {{
            padding: 30px;
        }}
        .info-section {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 25px;
        }}
        .info-row {{
            display: flex;
            margin-bottom: 15px;
            align-items: center;
        }}
        .info-row:last-child {{
            margin-bottom: 0;
        }}
        .info-label {{
            font-weight: 600;
            color: #495057;
            min-width: 80px;
            margin-right: 15px;
        }}
        .info-value {{
            color: #212529;
            flex: 1;
        }}
        .message-section {{
            background: white;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
        }}
        .message-section h3 {{
            margin: 0 0 15px 0;
            color: #495057;
            font-size: 18px;
        }}
        .message-content {{
            color: #212529;
            line-height: 1.7;
            white-space: pre-wrap;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
        .timestamp {{
            color: #6c757d;
            font-size: 12px;
            margin-top: 10px;
            text-align: center;
        }}
        @media only screen and (max-width: 600px) {{
            .container {{
                margin: 10px;
                border-radius: 8px;
            }}
            .header, .content, .footer {{
                padding: 20px;
            }}
            .info-row {{
                flex-direction: column;
                align-items: flex-start;
            }}
            .info-label {{
                margin-bottom: 5px;
            }}
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>📧 Nova poruka</h1>
            <p>Dobili ste novu poruku sa Eventura sajta</p>
        </div>
        
        <div class='content'>
            <div class='info-section'>
                <div class='info-row'>
                    <span class='info-label'>👤 Ime:</span>
                    <span class='info-value'>{senderName}</span>
                </div>
                <div class='info-row'>
                    <span class='info-label'>📧 Email:</span>
                    <span class='info-value'>{senderEmail}</span>
                </div>
            </div>
            
            <div class='message-section'>
                <h3>💬 Poruka:</h3>
                <div class='message-content'>{message}</div>
            </div>
        </div>
        
        <div class='footer'>
            <p>Ova poruka je automatski generisana sa Eventura kontakt forme.</p>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
    
    <div class='timestamp'>
        Poslato: {DateTime.Now:dd.MM.yyyy HH:mm}
    </div>
</body>
</html>";
        }

        public async Task SendEmailVerificationAsync(string toEmail, string userName, string verificationToken, string baseUrl)
        {
            var subject = "Verifikujte vaš email - Eventura";
            var htmlBody = GenerateEmailVerificationTemplate(userName, verificationToken, baseUrl);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        private string GenerateEmailVerificationTemplate(string userName, string verificationToken, string baseUrl)
        {
            var verificationUrl = $"{baseUrl}/verify-email?token={verificationToken}";
            
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Verifikujte vaš email - Eventura</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 600;
        }}
        .content {{
            padding: 40px 30px;
        }}
        .welcome-text {{
            font-size: 20px;
            color: #333;
            margin-bottom: 20px;
            text-align: center;
        }}
        .verification-button {{
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: 600;
            font-size: 16px;
            margin: 20px 0;
            transition: transform 0.2s;
        }}
        .verification-button:hover {{
            transform: translateY(-2px);
        }}
        .warning {{
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 5px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🎭 Verifikujte vaš email</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🎊
            </div>
            
            <p>Hvala vam što ste se registrovali na Eventura! Da biste završili registraciju, molimo vas da verifikujete vašu email adresu.</p>
            
            <div style='text-align: center;'>
                <a href='{verificationUrl}' class='verification-button'>
                    Verifikuj Email
                </a>
            </div>
            
            <div class='warning'>
                <strong>Važno:</strong> Ovaj link je važeći samo 24 sata. Ako ne kliknete na dugme u narednih 24 sata, moraćete ponovo da se registrujete.
            </div>
            
            <p>Ako dugme ne radi, možete kopirati sledeći link u vaš browser:</p>
            <p style='word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 5px; font-size: 12px;'>{verificationUrl}</p>
        </div>
        
        <div class='footer'>
            <p>Eventura - Vaš partner za nezaboravne događaje</p>
            <p>© 2025 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        public async Task SendPasswordResetEmailAsync(string toEmail, string userName, string resetToken, string baseUrl)
        {
            var subject = "Oporavak lozinke - Eventura";
            var htmlBody = GeneratePasswordResetTemplate(userName, resetToken, baseUrl);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendEmailChangeConfirmationAsync(string toEmail, string userName, string changeToken, string baseUrl)
        {
            var subject = "Potvrdite promenu email adrese - Eventura";
            var htmlBody = GenerateEmailChangeTemplate(userName, changeToken, baseUrl);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendEmailChangeNotificationAsync(string toEmail, string userName, string newEmail, string revertUrl)
        {
            var subject = "Obaveštenje o promeni email adrese - Eventura";
            var htmlBody = GenerateEmailChangeNotificationTemplate(userName, newEmail, revertUrl);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendDeactivationEmailAsync(string toEmail, string userName, string deactivationUrl)
        {
            var subject = "Deaktivacija naloga - Eventura";
            var htmlBody = GenerateDeactivationTemplate(userName, deactivationUrl);
            await SendSimpleEmailAsync(toEmail, subject, htmlBody);
        }

        private string GeneratePasswordResetTemplate(string userName, string resetToken, string baseUrl)
        {
            var resetUrl = $"{baseUrl}/reset-password?token={resetToken}";
            
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Oporavak lozinke - Eventura</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 600;
        }}
        .content {{
            padding: 40px 30px;
        }}
        .welcome-text {{
            font-size: 20px;
            color: #333;
            margin-bottom: 20px;
            text-align: center;
        }}
        .reset-button {{
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 25px;
            font-weight: 600;
            font-size: 16px;
            margin: 20px 0;
            transition: transform 0.2s;
        }}
        .reset-button:hover {{
            transform: translateY(-2px);
        }}
        .warning {{
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 5px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🔐 Oporavak lozinke</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🔑
            </div>
            
            <p>Primili smo zahtev za oporavak vaše lozinke na Eventura platformi. Da biste postavili novu lozinku, kliknite na dugme ispod.</p>
            
            <div style='text-align: center;'>
                <a href='{resetUrl}' class='reset-button'>
                    Postavi novu lozinku
                </a>
            </div>
            
            <div class='warning'>
                <strong>Važno:</strong> Ovaj link je važeći samo 1 sat. Ako ne kliknete na dugme u narednih 60 minuta, moraćete ponovo da zatražite oporavak lozinke.
            </div>
            
            <p>Ako niste vi zatražili oporavak lozinke, možete bezbedno ignorisati ovaj email.</p>
            
            <p>Ako dugme ne radi, možete kopirati sledeći link u vaš browser:</p>
            <p style='word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 5px; font-size: 12px;'>{resetUrl}</p>
        </div>
        
        <div class='footer'>
            <p>Eventura - Vaš partner za nezaboravne događaje</p>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateDeactivationTemplate(string userName, string deactivationUrl)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Deaktivacija naloga - Eventura</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 600;
        }}
        .content {{
            padding: 40px 30px;
        }}
        .welcome-text {{
            font-size: 20px;
            color: #333;
            margin-bottom: 20px;
            text-align: center;
        }}
        .deactivation-button {{
            display: inline-block;
            background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
            color: white;
            text-decoration: none;
            padding: 15px 30px;
            border-radius: 25px;
            font-weight: 600;
            font-size: 16px;
            margin: 20px 0;
            transition: all 0.3s ease;
        }}
        .deactivation-button:hover {{
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(231, 76, 60, 0.4);
        }}
        .warning {{
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>⚠️ Deaktivacija naloga</h1>
        </div>
        
        <div class='content'>
            <div class='welcome-text'>
                Zdravo {userName}! 🔐
            </div>
            
            <p>Primili smo zahtev za deaktivaciju vašeg naloga na Eventura platformi. Da biste potvrdili deaktivaciju, kliknite na dugme ispod.</p>
            
            <div style='text-align: center;'>
                <a href='{deactivationUrl}' class='deactivation-button'>
                    Deaktiviraj nalog
                </a>
            </div>
            
            <div class='warning'>
                <strong>Važno:</strong> Ova akcija je trajna i ne može se poništiti. Nakon deaktivacije, svi vaši podaci će biti obrisani.
            </div>
            
            <p>Ako niste vi zatražili deaktivaciju naloga, možete bezbedno ignorisati ovaj email.</p>
            
            <p>Ako dugme ne radi, možete kopirati sledeći link u vaš browser:</p>
            <p style='word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 5px; font-size: 12px;'>{deactivationUrl}</p>
        </div>
        
        <div class='footer'>
            <p>Eventura - Vaš partner za nezaboravne događaje</p>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }

        private string GenerateEmailChangeTemplate(string userName, string changeToken, string baseUrl)
        {
            var url = $"{baseUrl}/confirm-email-change?token={changeToken}";
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Potvrdite promenu email adrese</title>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background: #f4f4f4; }}
        .container {{ max-width: 600px; margin: 20px auto; background: white; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); overflow: hidden; }}
        .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 28px; text-align: center; }}
        .header h1 {{ margin: 0; font-size: 24px; font-weight: 600; }}
        .content {{ padding: 32px 28px; color: #333; }}
        .cta {{ text-align: center; margin: 24px 0; }}
        .btn {{ display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 24px; font-weight: 600; }}
        .note {{ background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 12px; border-radius: 8px; font-size: 14px; }}
        .footer {{ background: #f8f9fa; padding: 16px 24px; text-align: center; color: #6c757d; font-size: 13px; }}
    </style>
    </head>
    <body>
        <div class='container'>
            <div class='header'>
                <h1>Potvrdite promenu email adrese</h1>
            </div>
            <div class='content'>
                <p>Zdravo {userName},</p>
                <p>Primili smo zahtev da promenite email adresu povezanu sa vašim Eventura nalogom. Ovaj mejl je poslat na VAŠU TRENUTNU adresu radi potvrde.</p>
                <p>Ako ste vi pokrenuli ovu promenu, kliknite na dugme ispod da potvrdite i dovršite promenu na novi email koji ste uneli.</p>
                <div class='cta'>
                    <a href='{url}' class='btn'>Potvrdi promenu</a>
                </div>
                <p>Ako dugme ne radi, otvorite ovaj link u pregledaču:</p>
                <p style='word-break: break-all; background:#f8f9fa; padding:10px; border-radius:6px; font-size:12px;'>{url}</p>
                <div class='note'>Ovaj link važi 24 sata. Ako niste vi tražili promenu, ignorišite ovaj email.</div>
            </div>
            <div class='footer'>
                © 2025 Eventura
            </div>
        </div>
    </body>
</html>";
        }

        private string GenerateEmailChangeNotificationTemplate(string userName, string newEmail, string revertUrl)
        {
            return $@"
<!DOCTYPE html>
<html lang='sr'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>Obaveštenje o promeni email adrese - Eventura</title>
    <style>
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
        }}
        .container {{
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }}
        .header {{
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }}
        .header h1 {{
            margin: 0;
            font-size: 28px;
            font-weight: 300;
        }}
        .content {{
            padding: 30px;
        }}
        .notification-box {{
            background: #d4edda;
            border: 1px solid #c3e6cb;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
            text-align: center;
        }}
        .notification-text {{
            font-size: 18px;
            margin-bottom: 20px;
            color: #495057;
        }}
        .new-email-info {{
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }}
        .detail-row {{
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
        }}
        .detail-label {{
            font-weight: 600;
            color: #495057;
        }}
        .cta-button {{
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 25px;
            margin: 20px 0;
            font-weight: 600;
        }}
        .footer {{
            background: #f8f9fa;
            padding: 20px 30px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
            border-top: 1px solid #e9ecef;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>📧 Obaveštenje o promeni email adrese</h1>
        </div>
        
        <div class='content'>
            <div class='notification-box'>
                <h2>🎉 Vaša email adresa je uspešno promenjena!</h2>
                <p class='notification-text'>Zdravo {userName}, vaša email adresa je uspešno promenjena na {newEmail}.</p>
            </div>
            
            <div class='new-email-info'>
                <h3>📧 Nova email adresa:</h3>
                <div class='detail-row'>
                    <span class='detail-label'>Nova adresa:</span>
                    <span>{newEmail}</span>
                </div>
            </div>
            
            <div style='text-align: center;'>
                <a href='{revertUrl}' class='cta-button'>
                    Vrati na staru adresu
                </a>
            </div>
            
            <p>Ako dugme ne radi, možete kopirati sledeći link u vaš browser:</p>
            <p style='word-break: break-all; background: #f8f9fa; padding: 10px; border-radius: 5px; font-size: 12px;'>{revertUrl}</p>
        </div>
        
        <div class='footer'>
            <p>© 2024 Eventura. Sva prava zadržana.</p>
        </div>
    </div>
</body>
</html>";
        }
    }
} 