import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Shared presentation only: callers retain their existing action and guards. */
export function IconAction({
  label,
  children,
  className = "",
  title,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      {...props}
      type={type}
      className={`icon-button icon-action ${className}`.trim()}
      aria-label={label}
      title={title ?? label}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
