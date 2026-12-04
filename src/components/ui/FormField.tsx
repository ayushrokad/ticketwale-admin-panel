import React from 'react';

export interface FieldTextProps {
  id?: string;
  children?: React.ReactNode;
}

export function FieldHint({ id, children }: FieldTextProps) {
  if (!children) return null;
  return (
    <span id={id} className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
      {children}
    </span>
  );
}

export function FieldError({ id, children }: FieldTextProps) {
  if (!children) return null;
  return (
    <span id={id} role="alert" className="type-caption" style={{ color: 'var(--destructive-text)' }}>
      {children}
    </span>
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

export function FormField({ id, label, required, error, hint, children }: FormFieldProps) {
  return (
    <div className="tw-field">
      <label className="tw-label" htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden="true" style={{ color: 'var(--destructive-text)' }}>
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : hint ? (
        <FieldHint id={`${id}-hint`}>{hint}</FieldHint>
      ) : null}
    </div>
  );
}
