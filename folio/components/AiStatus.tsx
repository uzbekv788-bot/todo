'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import type { AiMode } from '@/lib/types';
import { Menu } from './ui/primitives';

interface Status {
  mock: boolean;
  primary: string;
  providers: { id: string; label: string; model: string; configured: boolean }[];
}

let cache: Promise<Status> | null = null;
export function useAiStatus() {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    cache ??= fetch('/api/ai/status').then((r) => r.json());
    cache.then(setS).catch(() => setS(null));
  }, []);
  return s;
}

const LABEL: Record<AiMode, string> = { auto: 'Авто', gemini: 'Gemini', groq: 'Groq' };

export function AiModeMenu() {
  const mode = useStore((s) => s.aiMode);
  const setMode = useStore((s) => s.setAiMode);
  const st = useAiStatus();
  const ready = st?.mock || st?.providers.some((p) => p.configured);
  return (
    <Menu
      testId="ai-mode"
      className="btn sm"
      label={
        <>
          <span className="dot" style={{ color: ready ? 'var(--green)' : 'var(--amber)' }} />
          AI: {LABEL[mode]}
        </>
      }
    >
      {(close) => (
        <>
          <div style={{ padding: '6px 9px 4px' }} className="eyebrow">
            Провайдер LLM
          </div>
          {(['auto', 'gemini', 'groq'] as AiMode[]).map((m) => {
            const p = st?.providers.find((x) => x.id === m);
            return (
              <button
                key={m}
                role="menuitemradio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  close();
                }}
              >
                <span style={{ width: 14 }}>{mode === m ? '●' : ''}</span>
                <span>
                  {m === 'auto' ? 'Авто (с fallback)' : p?.label}
                  <br />
                  <small className="muted mono" style={{ fontSize: 10.5 }}>
                    {m === 'auto'
                      ? `сначала ${st?.primary ?? 'gemini'}, при сбое — второй`
                      : `${p?.model ?? ''} · ${p?.configured ? 'ключ задан' : 'нет ключа'}`}
                  </small>
                </span>
              </button>
            );
          })}
          {st?.mock && (
            <div className="muted" style={{ fontSize: 11.5, padding: '6px 9px' }}>
              Включён режим AI_MOCK — детерминированные ответы без сети.
            </div>
          )}
        </>
      )}
    </Menu>
  );
}

export function ProviderBadge({ provider, model, fallbackFrom }: { provider?: string; model?: string; fallbackFrom?: string }) {
  if (!provider) return null;
  return (
    <span className="ai-meta" data-testid="ai-provider">
      {provider}
      {model ? ` · ${model}` : ''}
      {fallbackFrom ? ` · fallback с ${fallbackFrom}` : ''}
    </span>
  );
}
