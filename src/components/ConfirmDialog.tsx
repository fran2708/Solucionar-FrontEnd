import { useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  confirmLabel: string;
  /** when given, the dialog asks for a text value (prefilled with it) instead of just confirming */
  initialValue?: string;
  inputLabel?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
};

export default function ConfirmDialog({ title, confirmLabel, initialValue, inputLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(initialValue ?? "");

  useEffect(() => { ref.current?.showModal(); }, []);

  return (
    <dialog ref={ref} className="confirm-dialog" onCancel={onCancel} aria-labelledby="confirm-dialog-title">
      <form onSubmit={(e) => { e.preventDefault(); onConfirm(value); }}>
        <h3 id="confirm-dialog-title" className="confirm-dialog__title">{title}</h3>
        {initialValue !== undefined && (
          <div className="form-row">
            <label className="label">{inputLabel}</label>
            <input aria-label={inputLabel} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancelar</button>
          <button className="btn btn--primary">{confirmLabel}</button>
        </div>
      </form>
    </dialog>
  );
}
