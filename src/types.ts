export interface LaravelApiResponse<T = unknown> {
  status: "success" | "error";
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export interface SchedaSummary {
  id: number;
  nome: string;
  livello: string | null;
  tipo_allenamento: string | null;
  obiettivo: string | null;
  sessioni_settimanali: number | null;
  data_scadenza: string | null;
  creata_il: string;
}

export interface EsercizioScheda {
  id: number;
  nome: string;
  gruppo_muscolare: string;
  serie: number;
  ripetizioni: string;
  recupero_secondi: number | null;
  note: string | null;
  tecnica: string | null;
  giorno: number | null;
}

export interface SessioneEsercizio {
  id: number;
  nome_esercizio: string;
  tecnica: string | null;
  pesi: number[];
  ripetizioni: number[];
  note: string | null;
  completato: boolean;
}

export interface SessioneEseguita {
  id: number;
  data: string;
  giorno_esecuzione: number | null;
  ora_inizio: string | null;
  ora_fine: string | null;
  esercizi: SessioneEsercizio[];
}

export interface SchedaDettaglio extends SchedaSummary {
  esercizi_per_giorno: Record<string, EsercizioScheda[]>;
  sessioni_eseguite: SessioneEseguita[];
}

export interface McpToolResult {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}
