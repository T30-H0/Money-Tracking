"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import { TransactionForm } from "@/components/transactions/transaction-form";
import { FailedTransactionDrafts } from "@/components/transactions/failed-transaction-drafts";
import { useQuickAddSubmission } from "@/hooks/use-quick-add";
import { useFinanceData } from "@/hooks/use-finance-data";
import { DataLoadError } from "@/components/loading/data-load-error";
import { Skeleton } from "@/components/ui/skeleton";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFinance } from "@/context/finance-context";
import { toLocalDateString } from "@/lib/date";
import type { TransactionInput } from "@/schemas/transaction";
import { useLanguage } from "@/context/language-context";

interface QuickAddContextValue {
  openQuickAdd: () => void;
}

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const quickAdd = useQuickAddSubmission();
  const { openQuickAdd } = quickAdd;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";
      if (
        !isEditable &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === "n"
      ) {
        event.preventDefault();
        openQuickAdd();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openQuickAdd]);

  const value = useMemo(() => ({ openQuickAdd }), [openQuickAdd]);

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <QuickAddModal open={quickAdd.open} onOpenChange={quickAdd.changeOpen} draft={quickAdd.draft} onSubmit={quickAdd.submit} />
      <FailedTransactionDrafts failures={quickAdd.failures} modalOpen={quickAdd.open} onRestore={quickAdd.restore} onDismiss={quickAdd.dismiss} />
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const context = useContext(QuickAddContext);
  if (!context) {
    throw new Error("useQuickAdd must be used inside QuickAddProvider");
  }
  return context;
}

function QuickAddModal({
  open,
  onOpenChange,
  draft,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: TransactionInput | null;
  onSubmit: (values: TransactionInput) => void;
}) {
  const loading = useFinanceData(["categories"]);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { currency } = useFinance();
  const { t } = useLanguage();
  const defaultValues: TransactionInput = draft ?? {
    type: "expense",
    displayAmount: "",
    currency,
    categoryId: "",
    date: toLocalDateString(new Date()),
    note: "",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[92dvh] flex-col overflow-hidden p-0 sm:p-0"
        onOpenAutoFocus={(event) => {
          if (window.matchMedia("(pointer: coarse)").matches) {
            event.preventDefault();
            titleRef.current?.focus();
          }
        }}
      >
        <DialogHeader className="shrink-0 px-5 pb-3 pt-5 pr-12 sm:px-6 sm:pt-6 sm:pr-12">
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">{t("transaction.add")}</DialogTitle>
          <DialogDescription>
            {t("transaction.addDescription")}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:pb-6">
          {open && (loading.error ? <DataLoadError retry={loading.retry} /> : !loading.ready ? <Skeleton className="h-96 w-full" /> : <TransactionForm
            key={`${open}`}
            defaultValues={defaultValues}
            submitLabel={t("transaction.add")}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
          />)}
        </div>
      </DialogContent>
    </Dialog>
  );
}
