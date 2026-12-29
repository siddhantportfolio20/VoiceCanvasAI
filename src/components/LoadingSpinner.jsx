export default function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const dimension = size === 'sm' ? 'h-4 w-4 border-2' : size === 'lg' ? 'h-8 w-8 border-[3px]' : 'h-5 w-5 border-2';

  return (
    <span className="inline-flex items-center gap-2.5" role="status" aria-live="polite">
      <span
        className={`${dimension} animate-spin rounded-full border-[var(--line-strong)] border-t-[var(--accent)]`}
      />
      {label && (
        <span className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          {label}
        </span>
      )}
    </span>
  );
}
