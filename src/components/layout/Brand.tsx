import { cn } from '../../lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-bold tracking-tight whitespace-nowrap', className)}>
      <span aria-hidden="true" className="brand-mark h-[1.55em] w-[1.75em] bg-rail-accent" />
      <span>Smartbiz <span className="text-rail-accent">AI</span></span>
    </span>
  );
}
