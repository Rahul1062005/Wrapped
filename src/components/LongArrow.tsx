"use client";

interface LongArrowProps {
  direction?: "right" | "down";
  className?: string;
  strokeWidth?: number;
}

export function LongArrow({
  direction = "right",
  className = "",
  strokeWidth = 1.85,
}: LongArrowProps) {
  if (direction === "down") {
    return (
      <svg
        viewBox="0 0 20 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={className}
      >
        <path
          d="M10 2V31M10 31L4.5 25M10 31L15.5 25"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 38 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2 10H35M35 10L28.5 4M35 10L28.5 16"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
