import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-ink font-extrabold shadow-btn hover:bg-accent-hover active:translate-y-[2px] active:shadow-btn-pressed',
  secondary: 'bg-raise text-ink hover:bg-raise-2 border border-line shadow-[0_2px_0_color-mix(in_oklab,var(--color-ink)_14%,transparent)]',
  ghost: 'bg-transparent text-muted hover:bg-raise hover:text-ink',
  danger: 'bg-danger text-white font-bold hover:brightness-110',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-14 px-8 text-lg',
};

export function Button({ variant = 'secondary', size = 'md', className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    />
  );
}
