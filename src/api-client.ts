import axios, { AxiosInstance, AxiosError } from "axios";
import { LaravelApiResponse } from "./types.js";

// Token corrente in memoria — viene impostato all'avvio (da env) o tramite il tool login
let currentToken: string | null = process.env.LARAVEL_API_KEY ?? null;

export function setToken(token: string): void {
  currentToken = token;
}

export function getToken(): string | null {
  return currentToken;
}

function createApiClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: process.env.LARAVEL_API_BASE_URL,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    timeout: 15000,
  });

  // Inietta il token aggiornato ad ogni richiesta
  instance.interceptors.request.use((config) => {
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`;
    }
    return config;
  });

  return instance;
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
      return `Autenticazione fallita: token non valido o scaduto. Usa il tool "login" per autenticarti.`;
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

// Client senza interceptor auth — usato per endpoint pubblici (login, register)
const publicClient = axios.create({
  baseURL: process.env.LARAVEL_API_BASE_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export async function laravelPost<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  try {
    const response = await publicClient.post<LaravelApiResponse<T>>(path, body);
    const res = response.data;
    if (res?.data !== undefined) return res.data;
    return res as unknown as T;
  } catch (err) {
    const axiosError = err as AxiosError<LaravelApiResponse>;
    throw new Error(formatApiError(axiosError));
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
