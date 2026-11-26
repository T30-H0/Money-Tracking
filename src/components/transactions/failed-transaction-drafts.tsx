"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/context/language-context";
import type { FailedTransactionDraft } from "@/hooks/use-quick-add";

export function FailedTransactionDrafts({ failures, modalOpen, onRestore, onDismiss }: {
  failures: FailedTransactionDraft[];
  modalOpen: boolean;
  onRestore: (failure: FailedTransactionDraft) => void;
  onDismiss: (id: string) => void;
}) {
  const { t } = useLanguage();
  if (!failures.length) return null;
  return (
    <section aria-label={t("transaction.saveFailed")} className="fixed inset-x-4 top-[calc(4.5rem+env(safe-area-inset-top))] z-40 mx-auto max-h-[40dvh] max-w-md space-y-2 overflow-y-auto">
      {failures.map((failure) => (
        <Card key={failure.id} className="border-destructive/40 shadow-lg">
          <CardContent className="space-y-2 p-4">
            <div role="alert">
              <p className="text-sm font-semibold">{t("transaction.saveFailed")}</p>
              <p className="break-words text-sm">{failure.values.displayAmount} {failure.values.currency} · {failure.values.date}{failure.values.note ? ` · ${failure.values.note}` : ""}</p>
              <p className="text-sm text-muted-foreground">{t(failure.message)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={modalOpen} onClick={() => onRestore(failure)}>{t("transaction.restoreDraft")}</Button>
              <Button size="sm" variant="ghost" onClick={() => onDismiss(failure.id)}>{t("transaction.dismissDraft")}</Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
