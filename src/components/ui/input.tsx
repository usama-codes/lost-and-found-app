import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className = "", ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`
            w-full px-4 py-3 rounded-xl
            bg-[var(--input-bg)] border border-[var(--input-border)]
            text-[var(--text-primary)] placeholder-[var(--input-placeholder)]
            focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus)] focus:border-[var(--input-border-focus)]
            transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            hover:border-[var(--primary-border)]
            ${error ? "border-[var(--error)] focus:ring-[var(--error)]" : ""}
            ${className}
          `}
          {...props}
        />
        {error && (
          <p className="mt-2 text-sm text-[var(--error)] font-medium">{error}</p>
        )}
        {hint && !error && (
          <p className="mt-2 text-sm text-[var(--text-tertiary)]">{hint}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

