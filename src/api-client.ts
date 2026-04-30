import axios, { AxiosInstance, AxiosError } from "axios";
import { LaravelApiResponse } from "./types.js";

function createApiClient(): AxiosInstance {
  const baseURL = process.env.LARAVEL_API_BASE_URL;
  const token = process.env.LARAVEL_API_KEY;

  return axios.create({
    baseURL,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    timeout: 15000,
  });
}

const client = createApiClient();

function formatApiError(error: AxiosError<LaravelApiResponse>): string {
  if (!error.response) {
    return `Impossibile raggiungere il server Laravel (${error.message}). Verifica che LARAVEL_API_BASE_URL sia corretto e il server sia in esecuzione.`;
  }

  const { status, data } = error.response;
  const serverMessage = data?.message ?? "";

  switch (status) {
    case 401:
      return `Autenticazione fallita: token non valido o scaduto. Aggiorna LARAVEL_API_KEY nel file .env.`;
    case 403:
      return `Accesso negato: l'utente autenticato non ha i permessi necessari per questa operazione. Assicurati di usare il token di un account con ruolo adeguato (coach/atleta).`;
    case 404:
      return `Risorsa non trovata (HTTP 404).${serverMessage ? " " + serverMessage : ""} Verifica che l'ID fornito sia corretto.`;
    case 422:
      const errors = data?.errors
        ? Object.entries(data.errors)
            .map(([field, msgs]) => `  - ${field}: ${msgs.join(", ")}`)
            .join("\n")
        : "";
      return `Dati non validi (HTTP 422).${serverMessage ? " " + serverMessage : ""}${errors ? "\n" + errors : ""}`;
    default:
      if (status >= 500) {
        return `Errore interno del server Laravel (HTTP ${status}).${serverMessage ? " " + serverMessage : ""} Controlla i log del backend.`;
      }
      return `Errore HTTP ${status}.${serverMessage ? " " + serverMessage : ""}`;
  }
}

export async function laravelGet<T = unknown>(
  path: string,
  params?: Record<string, string | number>
): Promise<T> {
  try {
    const response = await client.get<LaravelApiResponse<T>>(path, { params });
    const body = response.data;

    if (body?.data !== undefined) {
      return body.data;
    }
    // Alcuni endpoint restituiscono la risorsa direttamente (es. SchedaResource)
    return body as unknown as T;
  } catch (err) {
    const axiosError = err as AxiosError<LaravelApiResponse>;
    throw new Error(formatApiError(axiosError));
  }
}
