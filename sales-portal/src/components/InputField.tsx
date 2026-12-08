import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { MaterialIcon } from './Icon';

export interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
  leadingIcon?: string;
  trailingAction?: ReactNode;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(function InputField(
  { label, error, helperText, leadingIcon, trailingAction, required, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={inputId} className="font-label text-label-lg text-on-surface">
        {label}
        {required ? (
          <span className="text-error ml-xs" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative flex items-center">
        {leadingIcon ? (
          <MaterialIcon
            name={leadingIcon}
            size={20}
            className="text-slate absolute left-3 pointer-events-none"
          />
        ) : null}

        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full py-sm rounded bg-surface text-on-surface border font-body text-body-md placeholder:text-medium-gray focus:border-primary focus:ring-2 focus:ring-primary-light focus:outline-none transition-colors duration-state-change ${
            leadingIcon ? 'pl-10' : 'pl-md'
          } ${trailingAction ? 'pr-11' : 'pr-md'} ${
            error ? 'border-error' : 'border-border-gray'
          } ${className}`.trim()}
          {...props}
        />

        {trailingAction ? (
          <div className="absolute right-2 flex items-center">{trailingAction}</div>
        ) : null}
      </div>

      {error ? (
        <span id={errorId} role="alert" className="font-label text-label-sm text-error">
          {error}
        </span>
      ) : helperText ? (
        <span id={helperId} className="font-label text-label-sm text-medium-gray">
          {helperText}
        </span>
      ) : null}
    </div>
  );
});
