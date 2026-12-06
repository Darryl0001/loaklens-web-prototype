import { useId, useState, type ReactNode } from 'react';
import { IconButton } from './ui';

interface FieldProps {
  label: string;
  name: string;
  value?: string;
  initial?: string;
  change?: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
  rows?: number;
  options?: { value: string; label: string }[];
  action?: ReactNode;
}

export function Field({ label, name, initial = '', value, change, error, type = 'text', autoComplete, rows, options, action }: FieldProps) {
  const id = useId();
  const [localValue, setLocalValue] = useState(initial);
  const current = value ?? localValue;
  const props = {
    id, name, value: current,
    onChange: (event: { target: { value: string } }) => (change ?? setLocalValue)(event.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };

  return <div>
    <div className={`form-field ${current || options ? 'has-value' : ''} ${error ? 'field-invalid' : ''}`}>
      {options ? <select {...props}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>
        : rows ? <textarea {...props} placeholder=" " rows={rows} />
        : <input {...props} type={type} placeholder=" " autoComplete={autoComplete} />}
      <label htmlFor={id}>{label}</label>
      {action}
    </div>
    {error && <p id={`${id}-error`} className="label-sm mt-1 px-4 text-error" role="alert">{error}</p>}
  </div>;
}

export function PasswordField({ confirmation, ...props }: Omit<FieldProps, 'type' | 'action'> & { confirmation?: boolean }) {
  const [shown, setShown] = useState(false);
  return <Field {...props} type={shown ? 'text' : 'password'}
    action={<IconButton icon={shown ? 'visibility_off_outlined' : 'visibility_outlined'}
      label={`${shown ? 'Hide' : 'Show'} ${confirmation ? 'password confirmation' : 'password'}`} onClick={() => setShown(!shown)} />} />;
}
