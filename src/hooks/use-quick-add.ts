"use client";

import { useCallback, useRef, useState } from "react";
import { useFinance } from "@/context/finance-context";
import { submitTransactionBackground } from "@/lib/submit-transaction-background";
import type { TransactionInput } from "@/schemas/transaction";
import type { MessageKey } from "@/i18n/messages";

export interface FailedTransactionDraft {
  id: string;
  values: TransactionInput;
  message: MessageKey;
}

export function useQuickAddSubmission() {
  const { addTransaction } = useFinance();
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const [draft, setDraft] = useState<TransactionInput | null>(null);
  const [failures, setFailures] = useState<FailedTransactionDraft[]>([]);
  const changeOpen = useCallback((next: boolean) => {
    openRef.current = next;
    setOpen(next);
  }, []);
  const openQuickAdd = useCallback(() => {
    if (openRef.current) return;
    setDraft(null);
    changeOpen(true);
  }, [changeOpen]);
  const dismiss = useCallback((id: string) => {
    setFailures((current) => current.filter((item) => item.id !== id));
  }, []);
  const restore = useCallback((failure: FailedTransactionDraft) => {
    if (openRef.current) return;
    setDraft({ ...failure.values });
    dismiss(failure.id);
    changeOpen(true);
  }, [changeOpen, dismiss]);
  const submit = useCallback((values: TransactionInput) => {
    if (!openRef.current) return;
    submitTransactionBackground(values, addTransaction, () => changeOpen(false), (input, message) => {
      const failure = { id: crypto.randomUUID(), values: input, message };
      setFailures((current) => [...current, failure]);
    });
  }, [addTransaction, changeOpen]);
  return { open, draft, failures, changeOpen, openQuickAdd, submit, restore, dismiss };
}
