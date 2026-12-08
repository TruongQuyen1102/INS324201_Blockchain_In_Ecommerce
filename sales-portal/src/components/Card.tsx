import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function Card({ children, className = '', ...props }: CardProps) {
  return (
    <section
      className={`bg-surface rounded-md border border-border-gray shadow-sm ${className}`.trim()}
      {...props}
    >
      {children}
    </section>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className = '' }: CardHeaderProps) {
  return (
    <header
      className={`px-lg py-md border-b border-border-gray flex flex-wrap items-center justify-between gap-md ${className}`.trim()}
    >
      <div className="flex flex-col gap-xs">
        <h2 className="font-title text-title-lg text-navy">{title}</h2>
        {subtitle ? <p className="font-label text-label-sm text-medium-gray">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}
