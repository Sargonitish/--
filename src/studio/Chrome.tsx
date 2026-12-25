"use client";

/* EDIT HERE: CHROME COMPONENTS (LOADER, NAVIGATION, MOBILE MENU, CURSOR) */

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X, FileText, Send, Sparkles } from "lucide-react";
import { gsap, reducedMotion, setupGsap } from "./motion";
import { me } from "./data";

import { DEFAULT_SITE_CONTENT, type SiteContent } from "../lib/site-defaults";

export function Loader({ onDone, name = DEFAULT_SITE_CONTENT.me.name }: { onDone: () => void; name?: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setupGsap();
    const root = el.current!;
    const hide = () => { root.style.display = "none"; };
    if (reducedMotion()) { hide(); onDone(); return; }

    // Pure CSS reveals "NITISH S" letter-by-letter immediately; wait until reveal, font, and background page load finish
    const isMobile = window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;
    let played = false;
    let fontsReady = false;
    let pageReady = document.readyState === "complete";
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(hard);
      window.clearTimeout(revealTimer);
      window.removeEventListener("load", onLoad);
      gsap.set(".ld-ch", { animation: "none", opacity: 1 });
      gsap.timeline({ onComplete: hide })
        .to(".ld-ch", { yPercent: -110, opacity: 0, duration: isMobile ? 0.35 : 0.55, ease: "power4.in", stagger: 0.02 })
        .to(root, { yPercent: -112, duration: isMobile ? 0.6 : 1, ease: "expo.inOut" }, "-=0.15")
        .call(onDone, undefined, isMobile ? "-=0.4" : "-=0.75");
    };
    const check = () => { if (played && fontsReady && pageReady) finish(); };
    const onLoad = () => { pageReady = true; check(); };
    if (!pageReady) window.addEventListener("load", onLoad, { once: true });

    const hard = window.setTimeout(() => {
      played = true; fontsReady = true; pageReady = true; finish();
    }, isMobile ? 6000 : 7000);

    Promise.all([
      document.fonts.load('400 100px "NitishHand"'),
    ]).catch(() => undefined).then(() => { fontsReady = true; check(); });

    const revealTimer = window.setTimeout(() => { played = true; check(); }, 1500);

    return () => {
      window.clearTimeout(hard);
      window.clearTimeout(revealTimer);
      window.removeEventListener("load", onLoad);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const parts = name.trim().split(/\s+/);
  const firstWord = parts[0] || "NITISH";
  const restWord = parts.slice(1).join(" ") || "S";

  return (
    <div className="loader" ref={el} aria-label={name}>
      <p className="ld-word" aria-hidden>
        {Array.from(firstWord.toUpperCase()).map((c, i) => <span key={i} className="ld-ch">{c}</span>)}
        <span className="ld-gap" />
        {Array.from(restWord.toUpperCase()).map((c, i) => <span key={`v${i}`} className="ld-ch o">{c}</span>)}
      </p>
      <div className="loader-curve" />
    </div>
  );
}

/* EDIT HERE: NAVIGATION BAR & MOBILE MENU */
export function Nav({ me = DEFAULT_SITE_CONTENT.me }: { me?: SiteContent["me"] }) {
  const [time, setTime] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const fmt = () =>
      new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
    const first = window.setTimeout(() => setTime(fmt()), 0);
    const id = window.setInterval(() => setTime(fmt()), 30000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, []);

  // Lock scroll when mobile menu is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="nav">
        {/* Desktop Left Nav (hidden on mobile) */}
        <nav className="nav-l desktop-nav" aria-label="Main menu desktop">
          <a className="pill-w" href="#about" data-cursor="GO">About</a>
          <a className="pill-w" href="#skills" data-cursor="GO">Skills</a>
          <a className="pill-w" href="#services" data-cursor="GO">Services</a>
          <a className="pill-w" href="#experience" data-cursor="GO">Experience</a>
        </nav>

        {/* Brand Logo Box */}
        <a className="logo neo-logo-box" href="#top" aria-label={`${me.name}, back to top`}>{me.logoText}</a>

        {/* Desktop Right (hidden on mobile) */}
        <div className="nav-r desktop-nav">
          <p className="nav-hours">{me.location}<br />{time ? `${time} IST` : " "}</p>
          <a className="cta" href="#contact" data-contact data-cursor="HI">
            <span>Hire me</span>
            <i><ArrowUpRight size={14} strokeWidth={2.4} /></i>
          </a>
        </div>

        {/* Mobile Hamburger Button (hidden on desktop) */}
        <button
          className="nav-burger mobile-only"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} strokeWidth={2.8} /> : <Menu size={22} strokeWidth={2.8} />}
        </button>
      </header>

      {/* Mobile Neo-Brutalist Drawer Menu */}
      {menuOpen && (
        <div className="mobile-drawer-overlay" onClick={closeMenu} role="dialog" aria-modal="true" aria-label="Mobile Navigation Menu">
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <span className="mobile-drawer-title">
                <Sparkles size={16} /> NAVIGATION
              </span>
              <button className="mobile-drawer-close" onClick={closeMenu} aria-label="Close menu">
                <X size={22} strokeWidth={2.5} />
              </button>
            </div>

            <nav className="mobile-nav-links" aria-label="Mobile navigation links">
              <a href="#about" onClick={closeMenu} className="mob-link">
                <span>01. ABOUT</span>
                <ArrowUpRight size={18} />
              </a>
              <a href="#skills" onClick={closeMenu} className="mob-link">
                <span>02. SKILLS</span>
                <ArrowUpRight size={18} />
              </a>
              <a href="#services" onClick={closeMenu} className="mob-link">
                <span>03. SERVICES</span>
                <ArrowUpRight size={18} />
              </a>
              <a href="#experience" onClick={closeMenu} className="mob-link">
                <span>04. EXPERIENCE</span>
                <ArrowUpRight size={18} />
              </a>
              <a href={me.resume} target="_blank" rel="noopener noreferrer" onClick={closeMenu} className="mob-link cv-link">
                <span className="flex items-center gap-2"><FileText size={18} /> RESUME (PDF)</span>
                <ArrowUpRight size={18} />
              </a>
            </nav>

            <div className="mobile-drawer-footer">
              <p className="mob-time-info">
                📍 {me.location} • {time ? `${time} IST` : "IST"}
              </p>
              <button
                className="mob-hire-btn"
                onClick={() => {
                  closeMenu();
                  window.dispatchEvent(new CustomEvent("contact:open"));
                }}
              >
                <Send size={16} /> INITIALIZE CONTACT
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* Custom Cursor (Touch devices automatically hidden via media queries) */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Only mount cursor logic on devices with fine pointer (mouse) and hover capability
    if (!window.matchMedia("(pointer: fine) and (hover: hover)").matches) return;
    const d = dot.current!;
    const x = gsap.quickTo(d, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(d, "y", { duration: 0.35, ease: "power3" });
    const move = (e: PointerEvent) => {
      d.style.opacity = "1";
      x(e.clientX);
      y(e.clientY);
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      if (t) {
        label.current!.textContent = t.dataset.cursor || "";
        d.classList.add("big");
      } else {
        d.classList.remove("big");
      }
    };
    const leave = () => { d.style.opacity = "0"; };
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); };
  }, []);

  return (
    <div className="cursor" ref={dot} aria-hidden>
      <span ref={label} />
    </div>
  );
}
