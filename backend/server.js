
const express = require('express');
const db = require('./database');

const app = express();
app.use(express.json());

// =====================================
// HEALTH CHECK
// =====================================

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP'
  });
});

// =====================================
// MONITORING APLIKACJI
// =====================================

const monitoring = {
  ostatniPomiarCPU: process.cpuUsage(),
  ostatniCzasPomiaru: process.hrtime.bigint(),
  ostatniCzasOdpowiedzi: 0,
  liczbaZapytan: 0
};

// Pomiar czasu odpowiedzi API.
app.use((req, res, next) => {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const czas = Number(process.hrtime.bigint() - start) / 1e6;

    monitoring.ostatniCzasOdpowiedzi = czas;
    monitoring.liczbaZapytan++;

    console.log(
      `[API] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${czas.toFixed(2)} ms`
    );
  });

  next();
});

// Endpoint udostępniający metryki monitoringu.
app.get('/api/metrics', (req, res) => {
  const aktualnyCPU = process.cpuUsage();
  const aktualnyCzas = process.hrtime.bigint();

  const roznicaCPU =
    (aktualnyCPU.user - monitoring.ostatniPomiarCPU.user) +
    (aktualnyCPU.system - monitoring.ostatniPomiarCPU.system);

  const roznicaCzas =
    Number(aktualnyCzas - monitoring.ostatniCzasPomiaru) / 1000;

  const cpu = roznicaCzas > 0
    ? Math.min(100, (roznicaCPU / roznicaCzas) * 100)
    : 0;

  monitoring.ostatniPomiarCPU = aktualnyCPU;
  monitoring.ostatniCzasPomiaru = aktualnyCzas;

  const pamiec = process.memoryUsage();

  res.status(200).json({
    cpu: Number(cpu.toFixed(2)),
    ram: Number((pamiec.rss / 1024 / 1024).toFixed(2)),
    czasOdpowiedzi: Number(
      monitoring.ostatniCzasOdpowiedzi.toFixed(2)
    ),
    liczbaZapytan: monitoring.liczbaZapytan,
    timestamp: new Date().toISOString()
  });
});

// =====================================
// CORS - KOMUNIKACJA Z FRONTENDEM
// =====================================

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

// =====================================
// PRZYGOTOWANIE DANYCH SALI
// =====================================

function przygotujSale(sala) {
  return {
    ...sala,
    wyposazenie: JSON.parse(sala.wyposazenie),
    dostepna: Boolean(sala.dostepna)
  };
}

// =====================================
// WALIDACJA DANYCH
// =====================================

function sprawdzSale(dane) {
  if (!dane || typeof dane !== 'object') {
    return 'Brak danych sali';
  }

  if (typeof dane.nazwa !== 'string' || !dane.nazwa.trim()) {
    return 'Nazwa sali jest wymagana';
  }

  if (typeof dane.budynek !== 'string' || !dane.budynek.trim()) {
    return 'Budynek jest wymagany';
  }

  if (!Number.isInteger(dane.pietro) || dane.pietro < 0) {
    return 'Niepoprawne piętro';
  }

  if (!Number.isInteger(dane.pojemnosc) || dane.pojemnosc <= 0) {
    return 'Niepoprawna pojemność';
  }

  if (
    !Array.isArray(dane.wyposazenie) ||
    !dane.wyposazenie.every(x => typeof x === 'string')
  ) {
    return 'Niepoprawne wyposażenie';
  }

  if (typeof dane.dostepna !== 'boolean') {
    return 'Niepoprawna dostępność';
  }

  return null;
}

// =====================================
// READ - WSZYSTKIE SALE
// =====================================

app.get('/api/sale', (req, res) => {
  const sale = db.prepare('SELECT * FROM sale').all();

  res.status(200).json(sale.map(przygotujSale));
});

// =====================================
// READ - JEDNA SALA
// =====================================

app.get('/api/sale/:id', (req, res) => {
  const sala = db.prepare('SELECT * FROM sale WHERE id = ?')
    .get(req.params.id);

  if (!sala) {
    return res.status(404).json({
      error: 'Nie znaleziono sali'
    });
  }

  res.status(200).json(przygotujSale(sala));
});

// =====================================
// CREATE - DODAWANIE SALI
// =====================================

app.post('/api/sale', (req, res) => {
  const blad = sprawdzSale(req.body);

  if (blad) {
    return res.status(400).json({
      error: blad
    });
  }

  const dane = req.body;

  const wynik = db.prepare(`
    INSERT INTO sale (
      nazwa, budynek, pietro,
      pojemnosc, wyposazenie, dostepna
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    dane.nazwa.trim(),
    dane.budynek.trim(),
    dane.pietro,
    dane.pojemnosc,
    JSON.stringify(dane.wyposazenie),
    dane.dostepna ? 1 : 0
  );

  const nowaSala = db.prepare(
    'SELECT * FROM sale WHERE id = ?'
  ).get(wynik.lastInsertRowid);

  res.status(201).json(przygotujSale(nowaSala));
});

// =====================================
// UPDATE - EDYTOWANIE SALI
// =====================================

app.put('/api/sale/:id', (req, res) => {
  const blad = sprawdzSale(req.body);

  if (blad) {
    return res.status(400).json({
      error: blad
    });
  }

  const dane = req.body;

  const wynik = db.prepare(`
    UPDATE sale
    SET nazwa = ?, budynek = ?, pietro = ?,
        pojemnosc = ?, wyposazenie = ?, dostepna = ?
    WHERE id = ?
  `).run(
    dane.nazwa.trim(),
    dane.budynek.trim(),
    dane.pietro,
    dane.pojemnosc,
    JSON.stringify(dane.wyposazenie),
    dane.dostepna ? 1 : 0,
    req.params.id
  );

  if (wynik.changes === 0) {
    return res.status(404).json({
      error: 'Nie znaleziono sali'
    });
  }

  const sala = db.prepare(
    'SELECT * FROM sale WHERE id = ?'
  ).get(req.params.id);

  res.status(200).json(przygotujSale(sala));
});

// =====================================
// DELETE - USUWANIE SALI
// =====================================

app.delete('/api/sale/:id', (req, res) => {
  const wynik = db.prepare(
    'DELETE FROM sale WHERE id = ?'
  ).run(req.params.id);

  if (wynik.changes === 0) {
    return res.status(404).json({
      error: 'Nie znaleziono sali'
    });
  }

  res.status(204).send();
});

// =====================================
// FRONTEND STATYCZNY (PRODUKCJA)
// =====================================

const path = require('path');
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

app.get(/^(?!\/(api|health)).*/, (req, res) => {
  res.sendFile(path.join(frontendDistPath, 'index.html'));
});

// =====================================
// URUCHOMIENIE SERWERA
// =====================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`SalaGo API + SQLite działa na porcie ${PORT}`);
  console.log('Monitoring CPU, RAM i czasu odpowiedzi API jest aktywny.');
});
