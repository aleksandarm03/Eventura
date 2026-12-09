// Test podaci za lokalni razvoj. BRIŠE postojeće podatke u bazi EventuraDb.
//   mongosh "mongodb://localhost:27017/EventuraDb" seed.js
//   docker exec -i eventura-mongo mongosh --quiet EventuraDb < seed.js
//
// Test nalozi (lozinka za sve: Test123!):
//   korisnik@eventura.test, organizator@eventura.test, dobavljac@eventura.test, admin@eventura.test

const LOZINKA = '$2a$11$F.suV1QhWrTHB/VWPYhXqOpjfUWbI1aGR8NMESJoslaU2IS39dPSu';

const dan = (pomak) => {
  // "danas" po srpskom vremenu (mongosh u Docker-u radi u UTC, pa bi oko ponoći dan bio pogrešan)
  const danas = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Belgrade" });
  const d = new Date(`${danas}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + pomak);
  return d;
};

['Users', 'Events', 'Tickets', 'Resources', 'Ratings', 'ResourceReservations', 'Notifications',
  'UserNotifications', 'Transactions', 'PendingRegistrations', 'CustomIcons'].forEach((c) => db.getCollection(c).deleteMany({}));

const id = { korisnik: new ObjectId(), organizator: new ObjectId(), dobavljac: new ObjectId(), admin: new ObjectId() };
const koncert = new ObjectId();
const festival = new ObjectId();

const resurs = {
  _id: new ObjectId(),
  Naziv: 'Parking mesto',
  Opis: 'Obezbeđeno parking mesto uz ulaz.',
  Tip: 'Parking',
  VlasnikId: id.dobavljac,
  Slika: '',
  Kategorija: 'Oprema',
  DatumOd: dan(0),
  DatumDo: dan(60),
  Dostupnost: true,
  Rezervacija: { ZaRezervaciju: true, Cena: NumberDecimal('300'), Kolicina: 20, Rezervisano: 0 },
};

const korisnik = (kljuc, ime, prezime, uloga, dodatno = {}) => ({
  _id: id[kljuc],
  Ime: ime,
  Prezime: prezime,
  DatumRodjenja: '1998-04-12',
  Email: `${kljuc}@eventura.test`,
  Lozinka: LOZINKA,
  Pol: 'Muški',
  Telefon: '+381641234567',
  Grad: 'Kragujevac',
  Drzava: 'RS',
  Role: uloga,
  Balans: NumberDecimal('0'),
  EmailVerifikovan: true,
  KupljeneKarte: [],
  KreiraniEventovi: [],
  PrijavljeniEventovi: [],
  Korpa: [],
  KreiraniResursi: [],
  RezervisaniResursi: [],
  FavoriteEventIds: [],
  Odobreno: true,
  CRM: false,
  ...dodatno,
});

db.Users.insertMany([
  korisnik('korisnik', 'Petar', 'Petrović', 'KORISNIK', { Balans: NumberDecimal('20000') }),
  korisnik('organizator', 'Olga', 'Organizator', 'ORGANIZATOR', {
    KreiraniEventovi: [koncert.toString(), festival.toString()],
    Organizacija: { PIB: '123456789', Naziv: 'Eventura d.o.o.', Adresa: 'Radoja Domanovića 12', Opis: 'Organizator događaja.', Logo: '' },
  }),
  korisnik('dobavljac', 'Dragan', 'Dobavljač', 'DOBAVLJAC', {
    KreiraniResursi: [resurs],
    PrijavljeniEventovi: [festival.toString()],
    Organizacija: { PIB: '987654321', Naziv: 'Oprema Plus', Adresa: 'Svetozara Markovića 3', Opis: 'Oprema za događaje.', Logo: '' },
  }),
  korisnik('admin', 'Ana', 'Admin', 'SUPER_ADMIN'),
]);

db.Resources.insertOne(resurs);

// Početni balans kupca mora imati i odgovarajuću transakciju (istorija u aplikaciji)
db.Transactions.insertOne({
  UserId: id.korisnik.toString(),
  Amount: NumberDecimal('20000'),
  Currency: 'RSD',
  Status: 'SUCCESS',
  PaymentType: 'BALANCE_TOPUP',
  CreatedAt: dan(-1),
  Description: 'Dopuna balansa',
});

const lokacija = (grad, lat, lon) => ({ Grad: grad, Mapa: '', Markeri: [{ Lat: lat, Lon: lon, Naziv: 'Ulaz', Boja: '#1976d2', Velicina: '20', Oblik: 'circle', CustomIcon: '', IconType: 'default' }], Granice: [] });

const dogadjaj = (_id, naziv, kategorija, grad, od, brojDana, dodatno = {}) => {
  const dani = Array.from({ length: brojDana }, (_, i) => ({
    Datum: dan(od + i),
    VremePocetka: '18:00',
    VremeZavrsetka: '23:00',
    Opis: `Program za dan ${i + 1}.`,
    Naziv: `Dan ${i + 1}`,
    PrijavljeniDobavljaci: [],
    PrijavljeniResursi: [],
  }));
  return {
    _id,
    OrganizatorId: id.organizator,
    Naziv: naziv,
    Opis: `Test događaj: ${naziv}.`,
    Kategorija: kategorija,
    Slike: [],
    DatumOd: dan(od),
    DatumDo: dan(od + brojDana - 1),
    VremePocetka: '18:00',
    Lokacije: [lokacija(grad, 44.0128, 20.9114)],
    Kapacitet: 1000,
    TipoviUlaznica: [
      {
        Tip: 'REGULAR',
        BundleKarta: { Cena: NumberDecimal('2500'), Kolicina: 500, BrKupljenihKarata: 0, Aktivna: true },
        DnevneKarte: dani.map((d, i) => ({ Dan: i + 1, Datum: d.Datum, Cena: NumberDecimal('1000'), Kolicina: 200, BrKupljenihKarata: 0, Aktivna: true })),
      },
    ],
    DobavljaciKategorije: ['Oprema'],
    Dani: dani,
    KupljeneKarte: [],
    Resursi: [],
    PromoKodovi: [{ Naziv: 'TEST10', Aktivnost: true, DatumDo: dan(90), Popust: NumberDecimal('10'), TipPopusta: 'percent', MaxIskoriscenja: 100, BrIskoriscenih: 0 }],
    PrijavljeniDobavljaci: [],
    Obavestenja: [],
    Blog: '',
    SmestajPonuda: '',
    Objavljeno: true,
    ...dodatno,
  };
};

const fest = dogadjaj(festival, 'Šumadija Fest', 'Festival', 'Kragujevac', 30, 3, { Resursi: [resurs], PrijavljeniDobavljaci: [id.dobavljac.toString()] });
fest.Dani[0].PrijavljeniDobavljaci = [id.dobavljac.toString()];
fest.Dani[0].PrijavljeniResursi = [{ ResourceId: resurs._id, SupplierId: id.dobavljac }];

db.Events.insertMany([dogadjaj(koncert, 'Koncert večeras', 'Koncert', 'Beograd', 0, 1), fest]);

print(`Ubačeno: ${db.Users.countDocuments()} korisnika, ${db.Events.countDocuments()} događaja.`);
