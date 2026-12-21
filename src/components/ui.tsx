import React from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { cn } from '../utils/cn';
import type { Direction } from '../resume/types';

export function Btn({ children, onClick, variant = 'primary', size = 'md', disabled, type = 'button', className, title, ariaLabel }: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  title?: string;
  ariaLabel?: string;
}) {
  const variants = {
    primary: 'bg-emerald-700 text-white border border-emerald-700 hover:bg-emerald-800',
    secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-50',
    ghost: 'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100',
    danger: 'bg-white text-red-700 border border-red-300 hover:bg-red-50',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-6 py-3 text-base rounded-xl gap-2',
  };
  return <button type={type} onClick={onClick} disabled={disabled} title={title} aria-label={ariaLabel}
    className={cn(
      'inline-flex items-center justify-center font-semibold transition-colors',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
      'disabled:cursor-not-allowed disabled:opacity-45',
      variants[variant], sizes[size], className,
    )}>
    {children}
  </button>;
}

const inputClass = (invalid?: boolean) => cn(
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400',
  'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1',
  invalid ? 'border-red-400 focus-visible:ring-red-500' : 'border-slate-300 focus:border-emerald-600',
);

interface BaseFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
}

export function TextField({ id, label, hint, error, required, value, onChange, placeholder, type = 'text', autoComplete }:
  BaseFieldProps & { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; autoComplete?: string }) {
  return <div>
    <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">
      {label}{required && <span className="ml-0.5 text-red-600" aria-hidden="true">*</span>}
    </label>
    <input id={id} type={type} value={value} placeholder={placeholder} autoComplete={autoComplete}
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      onChange={e => onChange(e.target.value)} className={inputClass(Boolean(error))} />
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    {!error && hint && <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>;
}

export function TextAreaField({ id, label, hint, error, value, onChange, placeholder, rows = 3 }:
  BaseFieldProps & { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <div>
    <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
    <textarea id={id} rows={rows} value={value} placeholder={placeholder}
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      onChange={e => onChange(e.target.value)} className={cn(inputClass(Boolean(error)), 'resize-y')} />
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    {!error && hint && <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>;
}

export function SelectField({ id, label, value, onChange, options }:
  BaseFieldProps & { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return <div>
    <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">{label}</label>
    <select id={id} value={value} onChange={e => onChange(e.target.value)}
      className={cn(inputClass(false), 'cursor-pointer')}>
      {options.map(option => <option key={option} value={option}>{option || 'Select level'}</option>)}
    </select>
  </div>;
}

export function CheckboxField({ id, label, checked, onChange }: {
  id: string; label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
    <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
      className="h-4 w-4 rounded border-slate-300 accent-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2" />
    {label}
  </label>;
}

export function OrderControls({ label, index, total, onMove }: {
  label: string; index: number; total: number; onMove: (direction: Direction) => void;
}) {
  return <div className="flex items-center gap-1">
    <button type="button" onClick={() => onMove(-1)} disabled={index <= 0}
      aria-label={`Move ${label} up`} title={`Move ${label} up`}
      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-35">
      <ArrowUp size={14} aria-hidden="true" />
    </button>
    <button type="button" onClick={() => onMove(1)} disabled={index >= total - 1}
      aria-label={`Move ${label} down`} title={`Move ${label} down`}
      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-35">
      <ArrowDown size={14} aria-hidden="true" />
    </button>
  </div>;
}

export function EmptyState({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
  return <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center">
    <p className="text-xs text-slate-600">{message}</p>
    {actionLabel && onAction && <Btn size="sm" variant="secondary" className="mt-3" onClick={onAction}>{actionLabel}</Btn>}
  </div>;
}

export function SectionHeader({ title, index, total, onMove, onRemove, removeLabel }: {
  title: string; index: number; total: number; onMove: (d: Direction) => void; onRemove: () => void; removeLabel: string;
}) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 mb-3">
    <h3 className="text-sm font-bold text-slate-900">{title}</h3>
    <div className="flex items-center gap-1.5">
      <OrderControls label={title} index={index} total={total} onMove={onMove} />
      <button type="button" onClick={onRemove} aria-label={removeLabel} title={removeLabel}
        className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
        <Trash2 size={14} aria-hidden="true" />
      </button>
    </div>
  </div>;
}
