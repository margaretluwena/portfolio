"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createSkyField, type SkyFieldOptions } from "@/components/sky-field/sky-field";

/*
  Link-preview directions, each drawn live at the card's real size (1200 by
  630) with the site's own sky engine, so the animated ones move here the
  way an exported clip would. The frames scale down to fit the window.
*/

const W = 1200, H = 630;

function Sky({ options, tall = 100 }: { options: SkyFieldOptions; tall?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fromVar = getComputedStyle(document.body).getPropertyValue("--font-sky").trim();
    const field = createSkyField(canvas, {
      game: false, pointerFx: false, hint: "", maxFps: 30,
      ...options,
      ...(fromVar ? { fontFamily: `${fromVar}, ui-monospace, Menlo, monospace` } : {}),
    });
    return () => field.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={ref} aria-hidden style={{ position: "absolute", left: 0, top: 0, width: "100%", height: `${tall}%`, display: "block" }} />;
}

function Frame({ id, name, note, children, bg = "#fff" }: { id: string; name: string; note: string; children: ReactNode; bg?: string }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, fontFamily: "var(--font-body)" }}>
        <span style={{ fontWeight: 700, fontSize: 15 }}>{id}. {name}</span>
        <span style={{ fontSize: 13, color: "rgba(0,0,0,0.55)" }}>{note}</span>
      </div>
      {/* the card at full size inside a box that scales it to the column */}
      <div className="lab-fit" style={{ position: "relative", width: "100%", aspectRatio: `${W} / ${H}`, overflow: "hidden", borderRadius: 10, border: "1px solid rgba(0,0,0,0.12)", background: bg }}>
        <div id={`card-${id}`} className="lab-card" style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", background: bg, overflow: "hidden" }}>
          {children}
        </div>
      </div>
    </section>
  );
}

const NAME = "MARGARET LUWENA";
const TAGLINE = "delighting in details"; // Margaret's pick, 2026-12-11 (was "indexing for delight", 2026-12-02)

export default function Lab() {
  const root = useRef<HTMLDivElement>(null);
  /* scale each 1200-wide card to its box */
  useEffect(() => {
    const fit = () => root.current?.querySelectorAll<HTMLElement>(".lab-fit").forEach((box) => {
      const card = box.querySelector<HTMLElement>(".lab-card");
      if (card) card.style.transform = `scale(${box.clientWidth / W})`;
    });
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  /* ?bare shows the one card alone at its real size, for exporting the image */
  const [bare, setBare] = useState(false);
  /* ?wind=5 speeds the drift for the animated export: at the page's own pace the clouds
     barely move within a five-second loop */
  const [wind, setWind] = useState<number | null>(null);
  useEffect(() => { const q = new URLSearchParams(window.location.search); setBare(q.has("bare")); setWind(Number(q.get("wind")) || 1.6); }, []);

  return (
    <div ref={root} className={bare ? "lab-bare" : undefined} style={{ position: "relative", zIndex: 5, minHeight: "100vh", background: "#f4f4f2", padding: "120px 5vw 80px" }}>
      <style>{`.lab-bare .lab-card { position: fixed !important; left: 0; top: 0; transform: none !important; z-index: 2147483647; } nextjs-portal { display: none !important; }`}</style>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 36, maxWidth: 1000, margin: "0 auto" }}>

        {/* direction A with tagline 1 (Margaret, 2026-12-02). No white box behind the type
            ("harsh", "jarring"): a feathered veil pales the glyphs under the words instead, so
            the sky runs on behind them and the type still reads */}
        <Frame id="A" name="Name in the sky" note="delighting in details">
          {wind !== null && <Sky tall={135} options={{ cellSize: 10, cover: 0.6, wind, depth: 1.25, hills: 0.1, flowers: 0, hillTexture: 0, seed: 11 }} />}
          <div style={{ position: "absolute", left: -40, bottom: -30, width: 760, height: 300, background: "radial-gradient(ellipse at 42% 55%, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.7) 45%, rgba(255,255,255,0) 72%)", filter: "blur(18px)" }} />
          <div style={{ position: "absolute", left: 72, bottom: 64, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: 76, letterSpacing: "-0.03em", lineHeight: 1, color: "#000" }}>{NAME}</div>
            <div style={{ fontFamily: "var(--font-body)", fontWeight: 500, fontSize: 40, letterSpacing: "-0.02em", lineHeight: 1.1, color: "#000" }}>{TAGLINE}</div>
          </div>
        </Frame>

      </div>
    </div>
  );
}
