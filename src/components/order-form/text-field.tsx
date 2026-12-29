import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface TextFieldInterface extends Omit<ComponentProps<"input">, "onChange"> {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  multiline?: boolean;
}

const fieldClass =
  "w-full rounded-input bg-surface px-4 text-[17px] placeholder:text-ink-faint aria-[invalid=true]:inset-ring-2 aria-[invalid=true]:inset-ring-late";

/** A labelled input with its error underneath. Text is 17px so iPhone doesn't zoom in. */
export default function TextField({ id, label, value, onChange, error, multiline, className, ...props }: TextFieldInterface) {
  // variables
  const errorId = `${id}-error`;
  const shared = {
    id,
    value,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="mt-[18px] mb-2 block text-[15px] font-semibold">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...shared}
          rows={3}
          placeholder={props.placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={cn(fieldClass, "min-h-[96px] py-3.5")}
        />
      ) : (
        <input {...props} {...shared} onChange={(event) => onChange(event.target.value)} className={cn(fieldClass, "h-[52px]")} />
      )}
      {error && (
        <p id={errorId} className="mt-2 text-sm font-semibold text-late">
          {error}
        </p>
      )}
    </div>
  );
}
