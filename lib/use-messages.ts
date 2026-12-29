"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { mapError } from "./errors";
import { showToast } from "./toast";

/** Turns any error into text in the reader's language. */
export function useErrorText(): (error: unknown) => string {
  const t = useTranslations();
  return useCallback(
    (error) => {
      const e = mapError(error);
      return e.key ? t(e.key) : e.message;
    },
    [t],
  );
}

export function useShowError(): (error: unknown) => void {
  const text = useErrorText();
  return useCallback((error) => showToast(text(error)), [text]);
}
