'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/components/ui';

/**
 * Text input with a suggestion list. Works on phones (tap a suggestion) and with
 * the keyboard (Arrow keys, Enter, or Tab to complete the first matching option).
 */
export function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  maxLength,
  hint,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  maxLength?: number;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const all = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of options) {
      const v = raw.trim();
      const key = v.toLowerCase();
      if (!v || seen.has(key)) continue;
      seen.add(key);
      out.push(v);
    }
    return out;
  }, [options]);

  const q = value.trim().toLowerCase();
  const matches = useMemo(() => {
    const list = q ? all.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q) : all;
    return list.slice(0, 12);
  }, [all, q]);

  const completion = useMemo(() => {
    if (!q) return null;
    return all.find((o) => o.toLowerCase().startsWith(q) && o.toLowerCase() !== q) ?? null;
  }, [all, q]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && !e.shiftKey && completion) {
      e.preventDefault();
      onChange(completion);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      setActive((i) => Math.min(Math.max(matches.length - 1, 0), i + 1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
      return;
    }
    if (e.key === 'Enter' && open && matches[active]) {
      e.preventDefault();
      pick(matches[active]);
      return;
    }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          closeTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="input"
        maxLength={maxLength}
      />
      {open && matches.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lift"
        >
          {matches.map((opt, i) => (
            <li key={opt} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(opt)}
                className={cn(
                  'flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm text-ink',
                  i === active ? 'bg-brand-50 text-brand-800' : 'hover:bg-brand-50',
                )}
              >
                <span className="truncate">{opt}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {completion ? (
        <p className="hint">
          Press{' '}
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-slate-600">
            Tab
          </kbd>{' '}
          to complete <span className="font-semibold text-brand-700">{completion}</span>
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}
