import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = 11023;

// Serve static files from the 'dist' directory (build folder)
app.use(express.static(path.join(__dirname, 'dist')));

// Catch-all route to serve index.html for any unmatched request
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`Frontend server listening at http://softeng.pmf.kg.ac.rs:${port}`);
});