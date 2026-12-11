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

export default function GlobalParticleGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];

    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let hasEntered = false;
    let isInside = false;

    const buildGrid = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = 26;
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
            r: 1.2 + Math.random() * 1.0,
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

    const onPointerMove = (e: PointerEvent) => {
      if (isTouch || e.pointerType === "touch") return;
      hasEntered = true;
      isInside = true;
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const onPointerLeave = () => {
      if (isTouch) return;
      isInside = false;
      targetX = -9999;
      targetY = -9999;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildGrid, 150);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const t = (now - startTime) * 0.001;

      if (!hasEntered || isTouch) {
        targetX = width * (0.5 + 0.3 * Math.sin(t * 0.45));
        targetY = height * (0.5 + 0.25 * Math.sin(t * 0.7 + 1.1));
      } else if (!isInside) {
        targetX = -9999;
        targetY = -9999;
      }

      pointerX += (targetX - pointerX) * 0.16;
      pointerY += (targetY - pointerY) * 0.16;

      const R = 0.24 * Math.min(width, height);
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

        p.vx += (p.homeX - p.x) * 0.024;
        p.vy += (p.homeY - p.y) * 0.024;
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;

        const distFromHome = Math.hypot(p.x - p.homeX, p.y - p.homeY);
        const alpha = Math.max(0, 0.24 - distFromHome / 140);

        if (alpha > 0.01) {
          ctx.fillStyle = `rgba(13, 13, 13, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const loop = (now: number) => {
      if (document.hidden) {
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
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const onVisibilityChange = () => {
      if (!document.hidden) startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas className="global-particle-grid" ref={canvasRef} aria-hidden="true" />;
}
