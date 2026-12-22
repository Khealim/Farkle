import { useEffect, useRef, useState } from 'react';

interface Props {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  holdMs?: number;
  className?: string;
}

/**
 * Press-and-hold button: the action only fires after the finger has stayed
 * down for `holdMs`, so a quick accidental tap can never trigger it.
 */
export function HoldButton({ label, onConfirm, disabled, holdMs = 650, className = '' }: Props) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const start = () => {
    if (disabled || timer.current !== null) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      if (navigator.vibrate) navigator.vibrate(30);
      onConfirm();
    }, holdMs);
  };

  useEffect(() => cancel, []);
  useEffect(() => {
    if (disabled) cancel();
  }, [disabled]);

  return (
    <button
      type="button"
      disabled={disabled}
      className={`btn btn-hold ${holding ? 'btn-holding' : ''} ${className}`}
      style={{ ['--hold-ms' as string]: `${holdMs}ms` }}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start();
      }}
      onKeyUp={cancel}
    >
      <span className="btn-hold-fill" />
      <span className="btn-hold-label">{label}</span>
    </button>
  );
}
