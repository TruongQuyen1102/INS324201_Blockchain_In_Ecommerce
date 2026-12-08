import type { HTMLAttributes } from 'react';

interface MaterialIconProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  size?: 16 | 18 | 20 | 22 | 24 | 28;
}

export function MaterialIcon({ name, size = 20, className = '', ...props }: MaterialIconProps) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined shrink-0 select-none ${className}`.trim()}
      style={{ fontSize: `${size}px` }}
      {...props}
    >
      {name}
    </span>
  );
}
