import { z } from "zod";
import { laravelPost, setToken } from "../api-client.js";
import { McpToolResult } from "../types.js";

export const schema = z.object({
  email: z.string().email().describe("Email dell'utente"),
  password: z.string().min(1).describe("Password dell'utente"),
});

export const definition = {
  name: "login",
  description:
    "Autentica un utente sul backend MyWorkout e memorizza il token per le chiamate successive. Deve essere chiamato prima di qualsiasi altro tool se non è configurato un token statico nel .env. Il token rimane valido per tutta la durata della sessione.",
};

type Input = z.infer<typeof schema>;

interface LoginResponse {
  token?: string;
  access_token?: string;
  user?: {
    id?: number;
    idUtente?: number;
    username?: string;
    email?: string;
    tipoUtente?: number;
  };
}

const ROLE_LABELS: Record<number, string> = {
  1: "Atleta",
  2: "Coach",
  3: "Admin",
};

export async function handler(input: Input): Promise<McpToolResult> {
  try {
    const data = await laravelPost<LoginResponse>("/login", {
      email: input.email,
      password: input.password,
    });

    const token = data.token ?? data.access_token;

    if (!token) {
      return {
        content: [
          {
            type: "text",
            text: "Login completato ma nessun token ricevuto nella risposta. Controlla il formato della risposta del backend.",
          },
        ],
        isError: true,
      };
    }

    setToken(token);

    const user = data.user;
    const ruolo = user?.tipoUtente ? (ROLE_LABELS[user.tipoUtente] ?? "Sconosciuto") : null;

    const output = {
      stato: "autenticato",
      utente: {
        id: user?.idUtente ?? user?.id ?? null,
        username: user?.username ?? null,
        email: user?.email ?? input.email,
        ruolo,
      },
      nota: "Token memorizzato. Puoi ora usare gli altri tool.",
    };

    return {
      content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
    };
  } catch (err) {
    return {
      content: [
        {
          type: "text",
          text: `Login fallito: ${(err as Error).message}`,
        },
      ],
      isError: true,
    };
  }
}
