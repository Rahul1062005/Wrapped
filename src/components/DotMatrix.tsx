"use client";

export function DotMatrix({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none grid grid-cols-5 gap-4 opacity-80 ${className}`}
    >
      {Array.from({ length: 25 }).map((_, i) => (
        <span
          key={i}
          className="h-1 w-1 rounded-full"
          style={{
            backgroundColor: "var(--dot-matrix)",
            opacity: i % 2 === 0 ? 0.9 : 0.45,
          }}
        />
      ))}
    </div>
  );
}
