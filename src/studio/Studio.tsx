"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import { gsap, motion, reducedMotion, ScrollTrigger, setupGsap } from "./motion";
import { Cursor, Loader, Nav } from "./Chrome";
import Hero from "./Hero";
import { About, Faq, Footer, Process, Ribbon, Services, Skills, Story } from "./Sections";

import { DEFAULT_SITE_CONTENT, type SiteContent } from "../lib/site-defaults";

const Contact = dynamic(() => import("./Contact"), { ssr: false });
const Chat = dynamic(() => import("./Chat"), { ssr: false });
const EasterEgg = dynamic(() => import("./EasterEgg"), { ssr: false });
const ParticleCloak = dynamic(() => import("./ParticleCloak"), { ssr: false });
const GlobalParticleGrid = dynamic(() => import("./GlobalParticleGrid"), { ssr: false });

export default function Studio({ content = DEFAULT_SITE_CONTENT }: { content?: SiteContent }) {
  const [ready, setReady] = useState(false);
  const lenis = useRef<Lenis | null>(null);
  const done = useCallback(() => { gsap.ticker.lagSmoothing(0); setReady(true); }, []);

  useEffect(() => {
    setupGsap();
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const reduce = reducedMotion();

    let l: Lenis | null = null;
    let tick: ((t: number) => void) | null = null;

    if (!isCoarse && !reduce) {
      l = new Lenis({ lerp: 0.09, smoothWheel: true });
      lenis.current = l;
      l.stop(); // locked until the loader hands over
      l.on("scroll", (e: Lenis) => { motion.velocity = e.velocity; ScrollTrigger.update(); });
      tick = (t: number) => l?.raf(t * 1000);
      gsap.ticker.add(tick);
    }

    const onClick = (e: MouseEvent) => {
      const trigger = (e.target as HTMLElement).closest<HTMLElement>("[data-contact]");
      if (trigger) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("contact:open"));
        return;
      }
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      e.preventDefault();
      const href = a.getAttribute("href")!;
      if (l) {
        l.scrollTo(href === "#top" ? 0 : href, { duration: 1.5 });
      } else {
        const target = href === "#top" ? document.body : document.querySelector(href);
        target?.scrollIntoView({ behavior: "smooth" });
      }
    };
    document.addEventListener("click", onClick);
    const onToggle = (e: Event) => {
      const isOpen = (e as CustomEvent<{ open: boolean }>).detail.open;
      document.documentElement.style.overflow = isOpen ? "hidden" : "";
      if (l) {
        if (isOpen) l.stop(); else l.start();
      }
    };
    window.addEventListener("contact:toggle", onToggle);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);

    return () => {
      if (tick) gsap.ticker.remove(tick);
      if (l) l.destroy();
      document.removeEventListener("click", onClick);
      window.removeEventListener("contact:toggle", onToggle);
      window.removeEventListener("load", refresh);
    };
  }, []);

  useEffect(() => {
    if (ready) lenis.current?.start();
  }, [ready]);

  return (
    <>
      <Loader name={content.me.name} onDone={done} />
      <Cursor />
      <Nav me={content.me} />
      <Contact me={content.me} />
      <Chat />
      <EasterEgg />
      {ready && <GlobalParticleGrid />}
      <main>
        <Hero ready={ready} content={content} />
        <Ribbon text={content.ribbonText} />
        <About content={content} />
        <Services items={content.services} />
        <Process items={content.process} />
        <Story experience={content.experience} education={content.education} certs={content.certs} />
        <Skills items={content.skills} bars={content.skillBars} />
        <Faq items={content.faq} />
        <ParticleCloak title={content.cloak.title} caption={content.cloak.caption} />
      </main>
      <Footer content={content} />
    </>
  );
}
