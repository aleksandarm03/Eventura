const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

const MONGO_URL = 'mongodb://localhost:27017';
const DB_NAME = 'EventuraDb';

const collections = [
  { name: 'Users', file: 'dummy_users.json' },
  { name: 'Events', file: 'dummy_events.json' },
  { name: 'Tickets', file: 'dummy_tickets.json' },
  { name: 'Resources', file: 'dummy_resources.json' },
];

async function importData() {
  const client = new MongoClient(MONGO_URL);
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    for (const { name, file } of collections) {
      const filePath = path.join(__dirname, file);
      if (!fs.existsSync(filePath)) {
        console.warn(`Fajl ${file} ne postoji, preskačem...`);
        continue;
      }
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const collection = db.collection(name);
      await collection.deleteMany({});
      if (Array.isArray(data) && data.length > 0) {
        await collection.insertMany(data);
        console.log(`Ubačeno ${data.length} dokumenata u kolekciju ${name}`);
      } else {
        console.log(`Nema podataka za kolekciju ${name}`);
      }
    }
    console.log('Import dummy podataka završen!');
  } catch (err) {
    console.error('Greška pri importu:', err);
  } finally {
    await client.close();
  }
}

importData(); 