"use client";

import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";

type ApiMutationOptions<TData, TError, TVariables> = {
  tag: string;
  method: string;
  mutationFn: (variables: TVariables) => Promise<TData>;
  invalidateKeys?: readonly (readonly unknown[])[];
  successMessage?: string | ((data: TData, variables: TVariables) => string | undefined);
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
  onError?: (error: TError, variables: TVariables) => void;
};

/** TanStack Query wrapper for POST/PUT/PATCH/DELETE endpoints. */
export function use_mutation<TData, TError = Error, TVariables = void>({
  tag,
  method,
  mutationFn,
  invalidateKeys = [["api", tag]],
  successMessage,
  onSuccess,
  onError,
}: ApiMutationOptions<TData, TError, TVariables>): UseMutationResult<TData, TError, TVariables> {
  const queryClient = useQueryClient();

  return useMutation<TData, TError, TVariables>({
    mutationKey: ["api", tag, method],
    mutationFn,
    onSuccess: async (data, variables) => {
      await Promise.all(invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      const fallback = typeof successMessage === "function"
        ? successMessage(data, variables)
        : successMessage;
      const backendMessage = data && typeof data === "object" && "message" in data && typeof data.message === "string"
        ? data.message.trim() : "";
      const message = backendMessage || fallback;
      if (message?.trim() && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("api:success", { detail: { message: message.trim() } }));
      }
      await onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("api:error", { detail: { error } }));
      onError?.(error, variables);
    },
  });
}
