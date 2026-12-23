export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div
          className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-strong)]"
          style={{ borderTopColor: "var(--accent)" }}
        />
        <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
          Loading...
        </p>
      </div>
    </div>
  );
}
