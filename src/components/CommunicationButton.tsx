import { useEffect, useRef, useState } from 'react';
import { CommunicationButton as ButtonType } from '../types';

interface Props {
  button: ButtonType;
  dwellMs: number;
  gazeMode: boolean;
  textScale: number;
  reducedMotion: boolean;
  onActivate: (button: ButtonType) => void;
  onTargetChange: (id: string | null) => void;
}

export function CommunicationButton({ button, dwellMs, gazeMode, textScale, reducedMotion, onActivate, onTargetChange }: Props) {
  const timerRef = useRef<number | undefined>(undefined);
  const [progress, setProgress] = useState(0);

  const cancel = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = undefined;
    setProgress(0);
    onTargetChange(null);
  };

  const begin = () => {
    if (!gazeMode) return;
    cancel();
    onTargetChange(button.id);
    const started = Date.now();
    timerRef.current = window.setInterval(() => {
      const next = Math.min(1, (Date.now() - started) / dwellMs);
      setProgress(next);
      if (next >= 1) {
        cancel();
        onActivate(button);
      }
    }, 35);
  };

  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      data-gaze-target="true"
      data-button-id={button.id}
      className={`communication-button tone-${button.color ?? 'blue'} ${progress > 0 ? 'is-dwelling' : ''} ${reducedMotion ? 'reduced-motion' : ''}`}
      onMouseEnter={begin}
      onMouseLeave={cancel}
      onFocus={begin}
      onBlur={cancel}
      onClick={() => { if (!gazeMode) onActivate(button); }}
      style={{ ['--text-scale' as string]: textScale }}
      aria-label={button.label}
    >
      <span className="button-emoji" aria-hidden="true">{button.emoji}</span>
      <span>{button.label}</span>
      {gazeMode && progress > 0 && <span className="dwell-ring" style={{ ['--progress' as string]: progress }} aria-hidden="true" />}
    </button>
  );
}
