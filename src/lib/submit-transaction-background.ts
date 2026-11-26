import type { TransactionInput } from "@/schemas/transaction";
import type { TransactionActionResult } from "@/types/finance";
import type { MessageKey } from "@/i18n/messages";

// The caller owns the result outside the form's lifetime. Never auto-retry a write.
export function submitTransactionBackground(
  values: TransactionInput,
  save: (input: TransactionInput) => Promise<TransactionActionResult>,
  close: () => void,
  failed: (input: TransactionInput, message: MessageKey) => void,
): void {
  const snapshot = { ...values };
  let pending: Promise<TransactionActionResult>;
  try {
    pending = save(snapshot);
  } catch {
    failed(snapshot, "error.serverUnavailable");
    close();
    return;
  }
  close();
  void pending.then(
    (result) => { if (!result.ok) failed(snapshot, result.message); },
    () => failed(snapshot, "error.serverUnavailable"),
  );
}
