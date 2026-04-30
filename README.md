# MyWorkout MCP Server

Server MCP (Model Context Protocol) in TypeScript che fa da bridge tra un LLM e le API del backend Laravel [MyWorkout](../my_workout/).

Utilizza il trasporto Stdio standard, autentica le richieste tramite Bearer token Sanctum e restituisce i dati in JSON leggibile dall'IA.

---

## Requisiti

- Node.js 18+
- npm
- Backend Laravel MyWorkout in esecuzione e raggiungibile

---

## Installazione

```bash
git clone <url-repo>
cd my_workout_mcp

npm install

cp .env.example .env
```

Apri `.env` e compila i valori:

```env
# URL base dell'API Laravel (senza slash finale)
LARAVEL_API_BASE_URL=http://localhost:8000/api

# Token Sanctum di un utente autenticato (coach o atleta)
LARAVEL_API_KEY=your-sanctum-token-here
```

Per ottenere un token Sanctum, effettua il login tramite `POST /api/login` sul backend Laravel.

---

## Avvio

**Modalità sviluppo** (esecuzione diretta con `tsx`, senza build):

```bash
npm run dev
```

**Modalità produzione:**

```bash
npm run build
npm start
```

Il server rimane in ascolto su Stdio e stampa i log di avvio su `stderr`.

---

## Tool disponibili

### `get_athlete_workouts` — Contesto: Coach

Recupera la lista dei workout assegnati a un atleta specifico.

- **Richiede:** token di un account con ruolo **coach** che abbia l'atleta nel proprio team
- **Input:** `athlete_id` (number) — ID dell'atleta (`idUtente`)
- **Route:** `GET /coach/athletes/{athlete_id}/workouts`

Esempio di output:
```json
{
  "athlete_id": 42,
  "totale_workout": 2,
  "workouts": [
    {
      "id": 7,
      "nome": "Scheda Forza - Fase 1",
      "livello": "intermedio",
      "tipo_allenamento": "push_pull_legs",
      "obiettivo": "forza",
      "sessioni_settimanali": 4,
      "data_scadenza": "2025-06-30",
      "creata_il": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

### `get_my_workouts` — Contesto: Atleta

Recupera la lista dei propri workout. L'atleta è identificato automaticamente dal token in uso.

- **Richiede:** token di un account con ruolo **atleta**
- **Input:** nessuno
- **Route:** `GET /workouts`

---

### `get_workout_details` — Contesto: Coach o Atleta

Recupera i dettagli completi di un workout: esercizi per giorno e storico sessioni eseguite (pesi, reps, note).

- **Input:**
  - `workout_id` (number) — ID del workout (`idScheda`)
  - `athlete_id` (number, opzionale) — se fornito, usa la route coach; altrimenti usa la route atleta
- **Route (atleta):** `GET /workouts/{workout_id}`
- **Route (coach):** `GET /coach/athletes/{athlete_id}/workouts/{workout_id}`

Esempio di output:
```json
{
  "id": 7,
  "nome": "Scheda Forza - Fase 1",
  "livello": "intermedio",
  "esercizi_per_giorno": {
    "giorno_1": [
      {
        "nome": "Squat",
        "gruppo_muscolare": "Quadricipiti",
        "serie": 4,
        "ripetizioni": "6-8",
        "recupero_secondi": 180,
        "note": null,
        "tecnica": null
      }
    ]
  },
  "sessioni_eseguite": {
    "totale": 3,
    "sessioni": [
      {
        "id": 12,
        "data": "2025-04-20",
        "ora_inizio": "09:00:00",
        "ora_fine": "10:15:00",
        "esercizi": [
          {
            "nome_esercizio": "Squat",
            "tecnica": null,
            "pesi": [100, 105, 105, 110],
            "ripetizioni": [8, 7, 7, 6],
            "note": "buona sessione",
            "completato": true
          }
        ]
      }
    ]
  }
}
```

---

## Test con MCP Inspector

Per testare i tool in modo interattivo senza un client LLM:

```bash
npm run build
npx @modelcontextprotocol/inspector node dist/index.js
```

Si aprirà un'interfaccia web locale che permette di chiamare i tool manualmente.

---

## Utilizzo con Docker Compose

Il server MCP è incluso come servizio nel `docker-compose.yml` del backend Laravel.

### Avvio

```bash
cd /path/to/my_workout

# Prima build
docker-compose build mcp

# Avvio (insieme a tutti gli altri servizi)
docker-compose up -d

# Oppure solo il servizio MCP
docker-compose up -d mcp
```

### Configurazione `.env` per Docker

Quando il server gira in Docker, Laravel è raggiungibile tramite il nome del servizio `nginx` nella rete interna. Aggiorna `my_workout_mcp/.env`:

```env
# URL interno alla rete Docker Compose (non localhost)
LARAVEL_API_BASE_URL=http://nginx/api

LARAVEL_API_KEY=your-sanctum-token-here
```

### Connessione del client LLM via Docker

Il container rimane in vita ma non espone porte HTTP — il protocollo è Stdio. Il client LLM si connette avviando un processo nel container con `docker exec`:

```bash
docker exec -i my_workout_mcp node dist/index.js
```

Ogni sessione LLM apre la propria connessione tramite `exec`, che viene chiusa al termine.

### Configurazione con Claude Desktop (via Docker)

```json
{
  "mcpServers": {
    "my-workout": {
      "command": "docker",
      "args": ["exec", "-i", "my_workout_mcp", "node", "dist/index.js"]
    }
  }
}
```

> Le variabili d'ambiente (`LARAVEL_API_BASE_URL`, `LARAVEL_API_KEY`) vengono lette dal file `.env` caricato al momento dell'avvio del container, non al momento dell'exec.

---

## Configurazione con Claude Desktop

Aggiungi questa sezione al file di configurazione di Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "my-workout": {
      "command": "node",
      "args": ["/path/to/my_workout_mcp/dist/index.js"],
      "env": {
        "LARAVEL_API_BASE_URL": "http://localhost:8000/api",
        "LARAVEL_API_KEY": "your-sanctum-token-here"
      }
    }
  }
}
```

---

## Aggiungere nuovi tool

1. Crea `src/tools/nome-tool.ts` con:
   - `schema`: oggetto Zod con i parametri di input
   - `definition`: `{ name, description }`
   - `handler`: funzione asincrona che chiama l'API e ritorna `McpToolResult`

2. Importa e aggiungi all'array `TOOLS` in `src/tools/index.ts`

3. Esegui `npm run build`

---

## Gestione degli errori

Se l'API Laravel restituisce un errore, il server lo traduce in un messaggio leggibile:

| Codice HTTP | Messaggio restituito all'LLM |
|---|---|
| 401 | Token non valido o scaduto |
| 403 | Accesso negato — ruolo insufficiente |
| 404 | Risorsa non trovata — verifica l'ID |
| 422 | Dati non validi + dettaglio campi |
| 5xx | Errore interno del server Laravel |
| Nessuna risposta | Server non raggiungibile |
