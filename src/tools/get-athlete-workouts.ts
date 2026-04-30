import { z } from "zod";
import { laravelGet } from "../api-client.js";
import { McpToolResult } from "../types.js";

export const schema = z.object({
  athlete_id: z
    .number()
    .int()
    .positive()
    .describe("ID dell'atleta di cui recuperare i workout (idUtente)"),
});

export const definition = {
  name: "get_athlete_workouts",
  description:
    "Recupera l'elenco di tutti i workout (schede di allenamento) programmati per un atleta specifico. Richiede un token di un coach che abbia quell'atleta nel proprio team.",
};

type Input = z.infer<typeof schema>;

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

export async function handler(input: Input): Promise<McpToolResult> {
  try {
    const raw = await laravelGet<WorkoutItem[] | { data: WorkoutItem[] }>(
      `/coach/athletes/${input.athlete_id}/workouts`
    );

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
      athlete_id: input.athlete_id,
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
          text: `Errore nel recupero dei workout dell'atleta ${input.athlete_id}: ${(err as Error).message}`,
        },
      ],
      isError: true,
    };
  }
}
