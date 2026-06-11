import { cloneElement, isValidElement, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Button({ className, children, variant = 'primary', asChild = false, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; children: ReactNode; asChild?: boolean }) {
  const variants = {
    primary: 'bg-gradient-to-r from-primary to-accent text-white shadow-glow hover:opacity-95',
    secondary: 'bg-surface/80 text-text-primary border border-border/70 hover:bg-surface',
    ghost: 'bg-transparent text-text-primary hover:bg-surface/80',
    danger: 'bg-danger text-white hover:opacity-95',
  };

  const sharedClassName = cn(
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60',
    variants[variant],
    className,
  );

  if (asChild && isValidElement(children)) {
    return cloneElement(children, {
      className: cn(sharedClassName, (children.props as { className?: string }).className),
      ...props,
    });
  }

  return (
    <button className={sharedClassName} {...props}>
      {children}
    </button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('glass-card', className)}>{children}</div>;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('w-full rounded-xl border border-border/70 bg-surface/80 px-4 py-2 text-sm text-text-primary outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20', className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return <select className={cn('w-full rounded-xl border border-border/70 bg-surface/80 px-4 py-2 text-sm text-text-primary outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20', className)} {...props}>{children}</select>;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('w-full rounded-xl border border-border/70 bg-surface/80 px-4 py-2 text-sm text-text-primary outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20', className)} {...props} />;
}

export function Badge({ className, tone = 'default', children }: { className?: string; tone?: 'default' | 'success' | 'warning' | 'danger' | 'info'; children: ReactNode }) {
  const tones = {
    default: 'bg-surface/80 text-text-primary border border-border/70',
    success: 'bg-success/15 text-success border border-success/20',
    warning: 'bg-warning/15 text-warning border border-warning/20',
    danger: 'bg-danger/15 text-danger border border-danger/20',
    info: 'bg-primary/15 text-primary border border-primary/20',
  };

  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium', tones[tone], className)}>{children}</span>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-white/8', className)} />;
}

export function Divider() {
  return <div className="h-px w-full bg-white/10" />;
}
