import { z } from "zod";
import { laravelGet } from "../api-client.js";
import { McpToolResult } from "../types.js";

export const schema = z.object({
  workout_id: z
    .number()
    .int()
    .positive()
    .describe("ID del workout (idScheda) di cui recuperare i dettagli"),
  athlete_id: z
    .number()
    .int()
    .positive()
    .optional()
    .describe(
      "ID dell'atleta (solo per coach). Se omesso, recupera il workout dell'atleta corrente."
    ),
});

export const definition = {
  name: "get_workout_details",
  description:
    "Recupera i dettagli completi di un workout: esercizi per giorno di esecuzione (con serie, reps, recupero, tecnica) e storico delle sessioni eseguite (data, pesi usati, reps effettive, note). Se athlete_id è fornito, opera in contesto coach; altrimenti in contesto atleta.",
};

type Input = z.infer<typeof schema>;

// Struttura grezza restituita da SchedaResource Laravel
interface RawEsercizio {
  idEse2Scheda?: number;
  idEsercizio?: number;
  nome?: string;
  nomeEsercizio?: string;
  gruppoMuscolare?: string;
  muscle_group?: string;
  serieTotali?: number;
  total_sets?: number;
  numeroRipetizioni?: string;
  reps?: string;
  recuperoXserie?: number;
  rest_per_set?: number;
  noteEsercizio?: string;
  notes?: string;
  tecnica?: string;
  technique?: string;
  giornoEsecuzione?: number;
  day?: number;
}

interface RawSessionExercise {
  id?: number;
  exercise_id?: number;
  nome?: string;
  technique?: string;
  weights?: number[];
  reps?: number[];
  note?: string;
  is_completed?: boolean;
}

interface RawSession {
  id?: number;
  session_date?: string;
  execution_day?: number;
  start_time?: string;
  end_time?: string;
  exercises?: RawSessionExercise[];
}

interface RawScheda {
  idScheda?: number;
  nomeScheda?: string;
  level?: string;
  training_type?: string;
  objective?: string;
  numeroAllSettimanali?: number;
  dataDiScadenza?: string;
  created_at?: string;
  // Formato SchedaResource: esercizi raggruppati per giorno
  esercizi_x_day?: Record<string, RawEsercizio[]>;
  // Formato alternativo: array piatto
  esercizi?: RawEsercizio[];
  sessions?: RawSession[];
}

function normalizeEsercizio(e: RawEsercizio) {
  return {
    id: e.idEse2Scheda ?? e.idEsercizio ?? null,
    nome: e.nomeEsercizio ?? e.nome ?? "(senza nome)",
    gruppo_muscolare: e.gruppoMuscolare ?? e.muscle_group ?? null,
    serie: e.serieTotali ?? e.total_sets ?? null,
    ripetizioni: e.numeroRipetizioni ?? e.reps ?? null,
    recupero_secondi: e.recuperoXserie ?? e.rest_per_set ?? null,
    note: e.noteEsercizio ?? e.notes ?? null,
    tecnica: e.tecnica ?? e.technique ?? null,
    giorno: e.giornoEsecuzione ?? e.day ?? null,
  };
}

function normalizeSession(s: RawSession) {
  return {
    id: s.id ?? null,
    data: s.session_date ?? null,
    giorno_esecuzione: s.execution_day ?? null,
    ora_inizio: s.start_time ?? null,
    ora_fine: s.end_time ?? null,
    esercizi: (s.exercises ?? []).map((ex) => ({
      id: ex.id ?? null,
      nome_esercizio: ex.nome ?? `esercizio #${ex.exercise_id ?? "?"}`,
      tecnica: ex.technique ?? null,
      pesi: ex.weights ?? [],
      ripetizioni: ex.reps ?? [],
      note: ex.note ?? null,
      completato: ex.is_completed ?? false,
    })),
  };
}

export async function handler(input: Input): Promise<McpToolResult> {
  const path =
    input.athlete_id !== undefined
      ? `/coach/athletes/${input.athlete_id}/workouts/${input.workout_id}`
      : `/workouts/${input.workout_id}`;

  try {
    const raw = await laravelGet<RawScheda>(path);

    // Normalizza esercizi per giorno
    let eserciziPerGiorno: Record<string, ReturnType<typeof normalizeEsercizio>[]> = {};

    if (raw.esercizi_x_day) {
      for (const [giorno, lista] of Object.entries(raw.esercizi_x_day)) {
        eserciziPerGiorno[`giorno_${giorno}`] = lista.map(normalizeEsercizio);
      }
    } else if (raw.esercizi) {
      // Raggruppa array piatto per giorno
      for (const e of raw.esercizi) {
        const key = `giorno_${e.giornoEsecuzione ?? e.day ?? "?"}`;
        if (!eserciziPerGiorno[key]) eserciziPerGiorno[key] = [];
        eserciziPerGiorno[key].push(normalizeEsercizio(e));
      }
    }

    const sessioni = (raw.sessions ?? []).map(normalizeSession);

    const output = {
      id: raw.idScheda ?? input.workout_id,
      nome: raw.nomeScheda ?? "(senza nome)",
      livello: raw.level ?? null,
      tipo_allenamento: raw.training_type ?? null,
      obiettivo: raw.objective ?? null,
      sessioni_settimanali: raw.numeroAllSettimanali ?? null,
      data_scadenza: raw.dataDiScadenza ?? null,
      creata_il: raw.created_at ?? null,
      esercizi_per_giorno: eserciziPerGiorno,
      sessioni_eseguite: {
        totale: sessioni.length,
        sessioni,
      },
    };

    return {
      content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
    };
  } catch (err) {
    return {
      content: [
        {
          type: "text",
          text: `Errore nel recupero dei dettagli del workout ${input.workout_id}: ${(err as Error).message}`,
        },
      ],
      isError: true,
    };
  }
}
