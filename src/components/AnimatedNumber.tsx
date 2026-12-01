import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../tycoon/economy';

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
  showDelta?: boolean;
}

export function AnimatedNumber({
  value,
  formatter = formatMoney,
  className = '',
  showDelta = false,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [deltaFlash, setDeltaFlash] = useState<{ amount: number; key: number } | null>(null);
  const prevValueRef = useRef(value);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = value;
    if (startVal === endVal) return;

    const diff = endVal - startVal;
    if (showDelta && Math.abs(diff) >= 1) {
      setDeltaFlash({ amount: diff, key: Date.now() });
    }

    const duration = 520;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(startVal + diff * eased);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(endVal);
        prevValueRef.current = endVal;
      }
    };

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafRef.current);
  }, [value, showDelta]);

  useEffect(() => {
    if (!deltaFlash) return;
    const timer = setTimeout(() => setDeltaFlash(null), 1600);
    return () => clearTimeout(timer);
  }, [deltaFlash]);

  return (
    <span className={`relative inline-flex items-center gap-1.5 tabular-nums ${className}`}>
      <span>{formatter(displayValue)}</span>
      {deltaFlash && (
        <span
          key={deltaFlash.key}
          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-md animate-sheet-up ${
            deltaFlash.amount > 0
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {deltaFlash.amount > 0 ? '+' : ''}
          {formatter(deltaFlash.amount)}
        </span>
      )}
    </span>
  );
}
