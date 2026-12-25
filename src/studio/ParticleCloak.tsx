"use client";

import { useEffect, useRef } from "react";

interface Particle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export default function ParticleCloak({
  title = "BUILT TO STAND OUT",
  caption = "// hover to part the cloak — Nitish S • Chennai",
}: {
  title?: string;
  caption?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];

    // Eased pointer state (lerp at 0.16)
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let hasEntered = false;
    let isInside = false;

    const buildGrid = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = Math.max(9, Math.min(width, height) / 22);
      const next: Particle[] = [];

      for (let y = step * 0.5; y < height; y += step) {
        for (let x = step * 0.5; x < width; x += step) {
          next.push({
            homeX: x,
            homeY: y,
            x,
            y,
            vx: 0,
            vy: 0,
            r: 1 + Math.random() * 1.6,
          });
        }
      }

      particles = next;

      if (!hasEntered) {
        pointerX = width * 0.5;
        pointerY = height * 0.5;
        targetX = pointerX;
        targetY = pointerY;
      }
    };

    buildGrid();

    const onPointerEnter = (e: PointerEvent) => {
      if (isTouch || e.pointerType === "touch") return;
      const rect = host.getBoundingClientRect();
      hasEntered = true;
      isInside = true;
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isTouch || e.pointerType === "touch") return;
      const rect = host.getBoundingClientRect();
      hasEntered = true;
      isInside = true;
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
    };

    const onPointerLeave = () => {
      if (isTouch) return;
      isInside = false;
      targetX = -9999;
      targetY = -9999;
    };

    host.addEventListener("pointerenter", onPointerEnter);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildGrid, 120);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let isVisible = true;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - startTime) * 0.001;

      // Before pointer enters (or permanently on touch), drift on a slow Lissajous
      if (!hasEntered || isTouch) {
        targetX = width * (0.5 + 0.28 * Math.sin(t * 0.55));
        targetY = height * (0.5 + 0.24 * Math.sin(t * 0.85 + 1.1));
      } else if (!isInside) {
        targetX = -9999;
        targetY = -9999;
      }

      pointerX += (targetX - pointerX) * 0.16;
      pointerY += (targetY - pointerY) * 0.16;

      const R = 0.34 * Math.min(width, height);
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const dx = p.x - pointerX;
        const dy = p.y - pointerY;
        const d = Math.hypot(dx, dy);

        if (d < R && d > 0.001) {
          const f = Math.pow(1 - d / R, 2) * 3.4;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }

        // Spring pull home + damp + integrate
        p.vx += (p.homeX - p.x) * 0.024;
        p.vy += (p.homeY - p.y) * 0.024;
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;

        const distFromHome = Math.hypot(p.x - p.homeX, p.y - p.homeY);
        const alpha = Math.max(0, 0.72 - distFromHome / 70);

        if (alpha > 0.01) {
          ctx.fillStyle = `rgba(245, 244, 239, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const loop = (now: number) => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (reduceMotion) {
        drawFrame(performance.now());
        return;
      }
      if (!rafId && isVisible && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) startLoop();
      },
      { threshold: 0.05 }
    );
    observer.observe(host);

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible) startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      host.removeEventListener("pointerenter", onPointerEnter);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section className="cloak-section" aria-label="Interactive Particle Cloak">
      <div className="cloak-plate" ref={hostRef}>
        <div className="cloak-under">
          <h2 className="cloak-title">{title}</h2>
          <p className="cloak-caption mono">{caption}</p>
        </div>
        <canvas className="cloak-canvas" ref={canvasRef} aria-hidden="true" />
      </div>
    </section>
  );
}
