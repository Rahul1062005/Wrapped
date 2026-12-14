"use client";

import { useEffect, useRef } from "react";

/**
 * Full-viewport interactive dot grid that renders the subtle background dots
 * and illuminates a smooth accent-colored spotlight around the user's cursor.
 */
export function InteractiveDotGrid() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Start ambient resting spotlight on upper-right hero area, then track cursor
    let targetX = width * 0.72;
    let targetY = Math.min(height * 0.28, 240);
    let currentX = targetX;
    let currentY = targetY;
    let pointerActive = false;
    let rafId = 0;

    function parseColorVars() {
      const styles = getComputedStyle(document.documentElement);
      const dotColor =
        styles.getPropertyValue("--dot-color").trim() ||
        "rgba(255, 236, 214, 0.065)";
      const accentHex =
        styles.getPropertyValue("--accent").trim() || "#e07a4b";
      return { dotColor, accentHex };
    }

    function hexToRgb(hex: string): [number, number, number] {
      const clean = hex.replace("#", "");
      if (clean.length === 3) {
        return [
          parseInt(clean[0] + clean[0], 16),
          parseInt(clean[1] + clean[1], 16),
          parseInt(clean[2] + clean[2], 16),
        ];
      }
      if (clean.length === 6) {
        return [
          parseInt(clean.slice(0, 2), 16),
          parseInt(clean.slice(2, 4), 16),
          parseInt(clean.slice(4, 6), 16),
        ];
      }
      return [224, 122, 75];
    }

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!pointerActive) {
        targetX = width * 0.72;
        targetY = Math.min(height * 0.28, 240);
      }
    }

    function handlePointerMove(e: MouseEvent | PointerEvent) {
      pointerActive = true;
      targetX = e.clientX;
      targetY = e.clientY;
    }

    function handleMouseLeave() {
      pointerActive = false;
    }

    function render() {
      if (!ctx) return;

      // Smooth spring follow
      const ease = prefersReducedMotion ? 1 : 0.16;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;

      ctx.clearRect(0, 0, width, height);

      const { dotColor, accentHex } = parseColorVars();
      const [ar, ag, ab] = hexToRgb(accentHex);

      const spacing = 36;
      const offsetX = 18;
      const offsetY = 18;
      const glowRadius = pointerActive ? 195 : 140;
      const maxAlpha = pointerActive ? 1 : 0.75;

      for (let x = offsetX; x < width; x += spacing) {
        for (let y = offsetY; y < height; y += spacing) {
          const dx = x - currentX;
          const dy = y - currentY;
          const dist = Math.hypot(dx, dy);

          if (dist < glowRadius) {
            const strength = Math.pow(1 - dist / glowRadius, 1.15);
            const radius = 1.2 + strength * 2.85;

            // Soft luminous glow halo around dots near the cursor
            if (strength > 0.15) {
              ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(
                strength * 0.34
              ).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(x, y, radius + 4.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Base dot underneath
            ctx.fillStyle = dotColor;
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();

            // Bright enlarged accent dot
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(
              Math.min(1, strength * maxAlpha * 1.15)
            ).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = dotColor;
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handlePointerMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
