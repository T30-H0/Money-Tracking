"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { CATEGORY_ICONS, CATEGORY_STYLES } from "@/constants/category.constants";
import { useFinance } from "@/context/finance-context";
import { getCategoryName } from "@/i18n/categories";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/finance";
import { useLanguage } from "@/context/language-context";

interface TransactionItemProps {
  transaction: Transaction;
  showDelete?: boolean;
  showDate?: boolean;
  onDeleteRequest?: () => void;
}

export function TransactionItem({
  transaction,
  showDelete = false,
  showDate = false,
  onDeleteRequest,
}: TransactionItemProps) {
  const { categories, format } = useFinance();
  const { t } = useLanguage();
  const category = categories.find((item) => item.id === transaction.categoryId);
  const Icon = CATEGORY_ICONS[category?.icon ?? "circle-ellipsis"];
  const pending = transaction.id.startsWith("optimistic-");
  const isIncome = transaction.type === "income";
  const categoryName = category ? getCategoryName(category, t) : t("dashboard.unknownCategory");

  const content = (<>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", CATEGORY_STYLES[category?.color ?? "slate"])} aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{transaction.note || categoryName}</p>
          {pending && <p role="status" className="text-xs text-muted-foreground">{t("transaction.saving")}</p>}
          <p className="mt-0.5 text-xs text-muted-foreground">{categoryName}{showDate && ` · ${formatDate(transaction.date)}`}</p>
        </div>
        <p className={cn("shrink-0 text-sm font-semibold tabular-nums", isIncome ? "text-emerald-600" : "text-foreground")}>
          {isIncome ? "+" : "−"}{format(transaction.amount)}
        </p>
  </>);

  return (
    <div className="flex items-center gap-1">
      {pending ? (
        <div aria-busy="true" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-3.5">{content}</div>
      ) : (
        <Link prefetch={false} href={`/transactions/${transaction.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-3.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring" aria-label={t("transactions.view", { name: transaction.note || categoryName })}>{content}</Link>
      )}
      {showDelete ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          aria-label={t("transaction.delete")}
          title={t("transaction.delete")}
          disabled={pending}
          onClick={onDeleteRequest}
        >
          <Trash2 className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}
