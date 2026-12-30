"use client";

import { readSession, SESSION_COOKIE } from "@/lib/auth";
import { browserApi } from "@/lib/api/browser-client";
import { ContentType } from "@/lib/api/generated/api-generated";

export type ApiEnvelope<T> = {
  status?: number;
  message?: string;
  data?: T;
  pagination?: {
    page?: number;
    limit?: number;
    total_datas?: number;
    total_pages?: number;
  };
};

export class HrisApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = "HrisApiError";
    this.status = status;
  }
}

export function unwrapEnvelope<T>(value: unknown): ApiEnvelope<T> {
  const response = value && typeof value === "object" && "data" in value ? (value as { data?: unknown }).data : value;
  return (response && typeof response === "object" ? response : {}) as ApiEnvelope<T>;
}

export function envelopeRows<T>(value: unknown): T[] {
  const envelope = unwrapEnvelope<T[]>(value);
  return Array.isArray(envelope.data) ? envelope.data : [];
}

export function envelopeData<T>(value: unknown): T | null {
  const envelope = unwrapEnvelope<T>(value);
  return envelope.data ?? null;
}

/**
 * Payload dari respons mentah `requestHrisApi` yang berbentuk `{ status, message, data }`.
 *
 * `unwrapEnvelope` sudah membuka bungkus `{ data: ... }` milik generated client,
 * sehingga memakai `.data` lagi akan membuka **dua** lapis. Fungsi ini hanya
 * membuka **satu** lapis `data` — pakai ini untuk hasil `requestHrisApi`.
 */
export function bodyData<T>(value: unknown): T | null {
  if (!value || typeof value !== "object" || !("data" in value)) return null;
  const payload = (value as { data?: unknown }).data;
  return payload === undefined || payload === null ? null : (payload as T);
}

export function apiErrorMessage(error: unknown, fallback = "Permintaan gagal diproses.") {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}

function browserToken() {
  if (typeof document === "undefined") return "";
  const cookie = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return readSession(cookie)?.token ?? "";
}

export async function uploadHrisFile(path: string, file: File, fields: Record<string, string> = {}) {
  return uploadHrisForm(path, fields, file);
}

export async function uploadHrisForm(path: string, fields: Record<string, string> = {}, file?: File) {
  const form = new FormData();
  if (file) form.append("file", file);
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  browserApi.setSecurityData(browserToken());
  try {
    const response = await browserApi.request({ path, method: "POST", body: form, type: ContentType.FormData, format: "json", secure: true });
    return response.data;
  } catch (error) {
    throw generatedApiError(error, "Unggah dokumen gagal.");
  }
}

function generatedApiError(error: unknown, fallback: string): HrisApiError {
  const response = error as { status?: number; error?: { message?: string | string[] } | null };
  const message = response?.error?.message;
  if (error instanceof HrisApiError) return error;
  if (error instanceof Error && !response?.status) return new HrisApiError(error.message || fallback);
  return new HrisApiError(Array.isArray(message) ? message.join(", ") : message || fallback, response?.status ?? 0);
}

export async function requestHrisApi<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  browserApi.setSecurityData(browserToken());
  const headers = new Headers(init.headers);
  const isForm = init.body instanceof FormData;
  const rawBody = init.body;
  let body: unknown = rawBody;
  if (!isForm && typeof rawBody === "string") {
    try { body = JSON.parse(rawBody); } catch { body = rawBody; }
  }
  try {
    const response = await browserApi.request<T>({
      path,
      method: init.method ?? "GET",
      body,
      type: isForm ? ContentType.FormData : ContentType.Json,
      format: "json",
      secure: true,
      headers: Object.fromEntries(headers.entries()),
      signal: init.signal,
    });
    return response.data;
  } catch (error) {
    throw generatedApiError(error, "Permintaan gagal diproses.");
  }
}

export async function requestHrisPdfPreview(path: string, payload: unknown): Promise<Blob> {
  const token = browserToken();
  const response = await fetch((process.env.NEXT_PUBLIC_API_BASE_URL ?? "") + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new HrisApiError(body?.message ?? "Pratinjau PDF LHU gagal dibuat.", response.status);
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/pdf")) {
    throw new HrisApiError("Server tidak mengembalikan PDF pratinjau.", response.status);
  }
  return response.blob();
}
