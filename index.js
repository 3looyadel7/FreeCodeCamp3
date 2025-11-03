require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');
const { URL } = require('url');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use('/public', express.static(`${process.cwd()}/public`));

// parse form & JSON bodies (FCC sends "url" from a form)
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Demo endpoint
app.get('/api/hello', (req, res) => {
  res.json({ greeting: 'hello API' });
});

/* ---------- URL Shortener Microservice ---------- */

// simple in-memory store: id => original URL
// (Resets on server restart; good enough for FCC tests)
const store = [];
const addUrl = (original) => {
  store.push(original);
  return store.length; // 1-based ids
};

app.post('/api/shorturl', (req, res) => {
  const input = req.body.url;

  // Basic format validation
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return res.json({ error: 'invalid url' });
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    return res.json({ error: 'invalid url' });
  }

  // DNS check to ensure hostname resolves (as per FCC guidelines)
  dns.lookup(parsed.hostname, (err) => {
    if (err) {
      return res.json({ error: 'invalid url' });
    }
    const id = addUrl(parsed.toString());
    res.json({ original_url: parsed.toString(), short_url: id });
  });
});

app.get('/api/shorturl/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > store.length) {
    return res.json({ error: 'No short URL found for the given input' });
  }
  const original = store[id - 1];
  return res.redirect(original);
});

/* ------------------------------------------------ */

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
