import {
  createContext,
  useContext,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "../../lib/utils";
export const FormErrorsContext = createContext<Record<string, string>>({});
export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const errors = useContext(FormErrorsContext);
  const error = errors[props.name || ""];
  return (
    <>
      <input
        className={cn("input", className)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${props.name}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${props.name}-error`} className="form-error">
          {error}
        </p>
      )}
    </>
  );
}
export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input textarea", className)} {...props} />;
}
