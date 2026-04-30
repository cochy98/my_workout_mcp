import { z } from "zod";
import { laravelGet } from "../api-client.js";
import { McpToolResult } from "../types.js";

export const schema = z.object({});

export const definition = {
  name: "get_my_workouts",
  description:
    "Recupera l'elenco di tutti i workout (schede di allenamento) dell'atleta corrente, identificato dal Bearer token in uso. Non richiede parametri.",
};

interface WorkoutItem {
  idScheda: number;
  nomeScheda: string | null;
  level: string | null;
  training_type: string | null;
  objective: string | null;
  numeroAllSettimanali: number | null;
  dataDiScadenza: string | null;
  created_at: string | null;
}

export async function handler(_input: z.infer<typeof schema>): Promise<McpToolResult> {
  try {
    const raw = await laravelGet<WorkoutItem[] | { data: WorkoutItem[] }>("/workouts");

    const items: WorkoutItem[] = Array.isArray(raw)
      ? raw
      : (raw as { data: WorkoutItem[] }).data ?? [];

    const workouts = items.map((w) => ({
      id: w.idScheda,
      nome: w.nomeScheda ?? "(senza nome)",
      livello: w.level ?? null,
      tipo_allenamento: w.training_type ?? null,
      obiettivo: w.objective ?? null,
      sessioni_settimanali: w.numeroAllSettimanali ?? null,
      data_scadenza: w.dataDiScadenza ?? null,
      creata_il: w.created_at ?? null,
    }));

    const output = {
      totale_workout: workouts.length,
      workouts,
    };

    return {
      content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
    };
  } catch (err) {
    return {
      content: [
        {
          type: "text",
          text: `Errore nel recupero dei workout: ${(err as Error).message}`,
        },
      ],
      isError: true,
    };
  }
}
