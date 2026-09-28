"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "./Dialog";
import {
  FREEZE_REASONS,
  FREEZE_REASON_LABELS,
  type FreezeReason,
} from "../../lib/types";

interface FreezeDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (input: {
    freezeReason: FreezeReason;
    freezeDescription: string;
  }) => void;
  userName: string;
  busy?: boolean;
  error?: string | null;
}

/** Case-sensitive, matching the word shown in the prompt. */
const CONFIRM_WORD = "FREEZE";

/**
 * Freezing a customer's account is not reversible from this screen, so it
 * requires a typed confirmation and, new in this pass, a structured reason.
 * The reason is not decoration: it is stored and audited, and it is the only
 * record of *why* an account was frozen once the operator's session is gone.
 */
export function FreezeDialog({
  open,
  onClose,
  onConfirm,
  userName,
  busy,
  error,
}: FreezeDialogProps) {
  const [reason, setReason] = useState<FreezeReason | "">("");
  const [description, setDescription] = useState("");
  const [typed, setTyped] = useState("");
  const [touched, setTouched] = useState(false);
  const panelRef = useRef<HTMLFormElement>(null);

  // Reset on open so a previous attempt's values never carry over.
  useEffect(() => {
    if (open) {
      setReason("");
      setDescription("");
      setTyped("");
      setTouched(false);
    }
  }, [open]);

  const descriptionError =
    touched && description.trim().length > 0 && description.trim().length < 10
      ? "Give at least a sentence (10 characters) so this is auditable later."
      : null;

  const typedMatches = typed === CONFIRM_WORD;
  const canSubmit = reason !== "" && description.trim().length >= 10 && typedMatches;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={busy}
      tone="danger"
      title="Freeze this account?"
      description={`${userName} will not be able to move money until an admin unfreezes the account.`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="freeze-form"
            disabled={!canSubmit || busy}
            className="btn-danger"
          >
            {busy ? "Freezing…" : "Freeze account"}
          </button>
        </>
      }
    >
      <form
        id="freeze-form"
        ref={panelRef}
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!canSubmit || busy) return;
          onConfirm({ freezeReason: reason as FreezeReason, freezeDescription: description.trim() });
        }}
        className="space-y-4 pb-4"
      >
        <div>
          <label
            htmlFor="freeze-reason"
            className="block text-sm font-medium text-text-primary"
          >
            Reason <span className="text-red-600">*</span>
          </label>
          <select
            id="freeze-reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value as FreezeReason)}
            className="input mt-1.5"
          >
            <option value="">Select a reason…</option>
            {FREEZE_REASONS.map((r) => (
              <option key={r} value={r}>
                {FREEZE_REASON_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="freeze-description"
            className="block text-sm font-medium text-text-primary"
          >
            What happened? <span className="text-red-600">*</span>
          </label>
          <textarea
            id="freeze-description"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="e.g. Multiple failed verifications followed by a transfer to a known mule account."
            aria-describedby={descriptionError ? "freeze-description-error" : undefined}
            aria-invalid={Boolean(descriptionError)}
            className="input mt-1.5 resize-y"
          />
          {descriptionError && (
            <p
              id="freeze-description-error"
              className="mt-1.5 text-sm text-red-600"
            >
              {descriptionError}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="freeze-confirm"
            className="block text-sm font-medium text-text-primary"
          >
            Type <span className="font-mono font-bold text-red-600">{CONFIRM_WORD}</span> to confirm
          </label>
          <input
            id="freeze-confirm"
            required
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="input mt-1.5 font-mono"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
