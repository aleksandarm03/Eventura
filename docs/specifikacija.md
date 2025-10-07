# EVENTURA 
###  Specifikacija projekta 

# 1. O projektu

Aplikacija za organizaciju decentralizovanih događaja predstavlja sveobuhvatno softversko rešenje koje pojednostavljuje planiranje, koordinaciju i upravljanje različitim događajima. Namenjena je organizatorima, dobavljačima i učesnicima, nudeći jednostavne alate koji omogućavaju efikasnu upotrebu.

# 2. Uloge korisnika aplikacije

- **Organizatori:** Planiraju događaje, upravljaju resursima i koordiniraju sa dobavljačima putem web aplikacije.
- **Dobavljači:** Pružaju resurse (prostor, oprema, hrana) i upravljaju zahtevima kroz web interfejs.
- **Učesnici:** Koriste mobilnu aplikaciju za kupovinu karata, check-in/check-out i pregled informacija o događajima i smeštaju.


### Problemi koje softversko rešenje rešava

- Kompleksno upravljanje resursima i njihovom dostupnošću.
- Neefikasna komunikacija između organizatora, dobvavljača i učesnika.
- Poteškoće u prodaji karata, check-in/check-out procesima i rezervaciji smeštaja.
- Nedostatak centralizovanog prikaza rasporeda i lokacija događaja.
  
  
## 2. Funkcionalnosti 

Aplikacija za organizaciju decentralizovanih događaja nudi sveobuhvatan sistem za upravljanje tim događajima, što olakšava saradnju između organizatora, dobavljača i učesnika. U nastavku su prikazane funkcije podeljene u grupe prema važnosti implementacije.
Web aplikacija

Web aplikacija
==================
**Osnovne funkcionalnosti**
-----------------------

*   Logovanje / Kreiranje naloga
    
    *   kao organizator
        
    *   kao dobavljač (fizičko lice (JMBG) ili organizacija (firma + obavezni PIB))
        
*   Profil organizatora
    
    *   profilna slika, informacije, mogućnost uređivanja
        
*   Kreiranje događaja
    
    *   lista dobavljača
        
        
*   Pregled i upravljanje događajima organizatora
    
    *   osnovne informacije (datum, vreme početka)
        
    *   grafički prikaz događaja sa detaljnijim informacijama
        
    
        
*   Pregled događaja za dobavljače
    
    *   lista predstojećih događaja sa filterom za period (3 dana, 7 dana, mesec)
        
*   Upravljanje resursima dobavljača
    
    *   prijava resursa i period dostupnosti
        
*   Upravljanje korisnicima (organizatori, dobavljači, učesnici)
    
*   Upravljanje resursima
    
    *   praćenje prostora, opreme, hrane (tip, količina, kapacitet, dobavljač)
        
*   Uparivanje resursa sa korisnicima (automatsko i ručno)
    
*   Kalendarski / Geografski prikaz
    
    *   vizuelni prikaz rasporeda događaja i rezervacija
        
    *   interaktivna mapa lokacija putem OpenStreetMap
        

Dodatne funkcionalnosti
-----------------------

*   Komunikacija: poruke i notifikacije za koordinaciju
    
*   Tabelarni prikazi: sortiranje i filtriranje podataka
    
*   Responzivni dizajn (da se lepo koristi i na mobilnim uređajima)
*   dodavanje promo koda za popust na kartu (ograničen broj)
        
*   deo za objave i informacije o promenama događaja

Poželjne / Opcione funkcionalnosti
----------------------------------

*   Analitika: izveštaji o prodaji, prisustvu i korišćenju resursa
    
*   Finansijski pregled: praćenje troškova i prihoda
    
*   Upravljanje novinarima: akreditacije i pristup resursima
    

Mobilna aplikacija
==================

Osnovne funkcionalnosti
-----------------------

*   Logovanje / Kreiranje naloga
    
*   Profil korisnika
    
    *   profilna slika, informacije, uređivanje
        
    *   dodavanje balansa (karticom)
        
*   Pregled balansa
    
*   Kupovina karata
    
    *   unos promo koda za popust
        
*   Pregled liste predstojećih događaja
    
*   Pregled događaja za koje korisnik poseduje kartu
    
    *   prikaz obaveštenja koje je organizator dodao (promene vremena, vesti)
        
    *   opcionalno poseban tab sa vestima o svim korisnikovim događajima
 
    

Poželjne / Opcione funkcionalnosti
----------------------------------

*   Provera fizičke karte (npr. sken QR koda ili slično)
  
*   Check-in / Check-out na događajima (poželjno)
    
*   Informacije o smeštaju (poželjn<<o)
# 3.Arhitektura
**Backend**
- **Opis** JavaScript biblioteka za izgradnju interaktivnih korisničkih interfejsa. 
- **Uloga** Glavna tehnologija za frontend web aplikacije, koristi se za kreiranje responzivnih interfejsa za organizatore i dobavljače, uključujući dashboard-e, kalendare i tabele.
- **Razlog izbora** leksibilnost, široka zajednica, bogat ekosistem biblioteka. Lakše ga je savladati (u poređenju sa Angular-om). 
  
**React Native**
- **Opis** Framework za razvoj nativnih mobilnih aplikacija koristeći React.
- **Uloga** Razvoj mobilne aplikacije za učesnike, omogućavajući funkcionalnosti poput kupovine karata, check-in/check-out putem QR kodova i geografskog prikaza. 
- **Razlog izbora** Omogućava razvoj za iOS i Android sa jednom kodnom bazom, uz deljenje logike sa web aplikacijom (React).  

**Baza podataka**
- **MongoDb baza**  
- **Uloga** Čuvanje podataka o korisnicima, resursima, događajima, kartama, rezervacijama smeštaja i akreditacijama. 
- **Razlog izbora** Lako povezivanje sa .NET Core