import type { ReactNode } from 'react';

interface Props {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  error?: string;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  hint?: ReactNode;
}

export function Field({ label, name, type = 'text', required, error, defaultValue, placeholder, autoComplete, hint }: Props) {
  return (
    <div className={`field ${error ? 'bad' : ''}`}>
      <label htmlFor={name} className={required ? 'req' : ''}>{label}</label>
      <input suppressHydrationWarning
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-err` : undefined}
        className="input"
      />
      {hint && <p className="mt-1 text-base text-muted">{hint}</p>}
      {error && <p id={`${name}-err`} role="alert" className="err">{error}</p>}
    </div>
  );
}

export function CheckField({ name, error, children, value }: { name: string; error?: string; children: ReactNode; value?: string }) {
  return (
    <div className={`field ${error ? 'bad' : ''}`}>
      <label className="check">
        <input suppressHydrationWarning type="checkbox" name={name} value={value ?? 'on'} aria-invalid={error ? true : undefined} />
        <span className="box" aria-hidden="true" />
        <span>{children}</span>
      </label>
      {error && <p role="alert" className="err">{error}</p>}
    </div>
  );
}
