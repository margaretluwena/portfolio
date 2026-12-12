"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

/*
  ASCII minimap for the case studies (Margaret, 2026-10-21; ref
  devouringdetails.com's tick minimap). Once the nav pill has left, this is
  the piece of the site's own language that stays on the page. It lives in
  the LEFT gutter, the rail's labels sitting on it:

    track    one "·" per row in the sky's mono face, 9px rows, so the
             column is dense
    lens     where you are: the project's accent (--study-blue) drawn in
             the sky's dither characters. Between headers it runs nearly
             flat, a thread one to three cells wide; reaching a header it
             swells to five at its middle. It follows the scroll on a SPRING,
             so it lags a touch and settles, and its pattern walks with
             time like a cloud rim - it reads as alive, not pasted on
    markers  the sections are FANNED evenly down the track, a fixed dash
             and the name at each, and the lens travels between them at
             whatever pace the section's length demands - a long section
             moves it slowly, a short one quickly (Margaret, 2026-10-21).
             So the track IS the list. As the lens reaches a marker it
             bulges (the lens alone, never the dash) and the name turns
             to ink
    up       an arrow pill at the foot of the track: back to the top. It
             fades in once the page has scrolled past the nav pill's leaving
             point (160px) and is not a target before that (2026-11-02)

  SPRINGS (2026-12-10, "J" of the scrollbar lab, picked by Margaret after two
  rounds: Sway's shape with no lean, Ripple's pointer response and word
  bounce, Jelly's wobble on scroll). The drawing above is replaced: every row
  is a spring tied to the rows above and below it. A row at rest is one "-",
  a section's row "~~~"; a push from the pointer or from the marker passing
  lengthens rows toward the names, overshoots, and ripples along the rail
  before it stops. The marker is "#" rows in the accent. The names ride their
  own row's spring, and the section you are in sits 6px further out. Nothing
  moves once it has settled. Reduced motion: rows jump to their targets.

  Interactive: click anywhere on the track to go there, drag the lens,
  click a name to jump to that section. The native scrollbar is hidden on
  studies (globals.css) while this is mounted. Reduced motion: no spring,
  no walk, no burst. Phones keep the native bar (md+ only).
*/

const CELL = 9;

type Section = { id: string; name: string; child?: boolean; parent?: boolean };

export default function AsciiScrollbar({ sections = [] }: { sections?: Section[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [rows, setRows] = useState(0);
  const [frac, setFrac] = useState(1); // viewport / page
  const [marks, setMarks] = useState<(Section & { p: number })[]>([]);
  const [past, setPast] = useState(false); // scrolled beyond the top: shows the back-to-top pill
  const drag = useRef(false);

  /* scroll progress, unsprung: the springs below chase it */
  const [sp, setSp] = useState(0);
  const progress = { set: setSp };
  const [, paint] = useState(0);
  const sim = useRef({ x: new Float32Array(0), v: new Float32Array(0), lens: 0, lensV: 0, at: 0, hover: null as number | null, raf: 0, last: 0 });

  useEffect(() => {
    const measure = () => {
      const el = document.scrollingElement ?? document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setFrac(Math.min(1, el.clientHeight / Math.max(1, el.scrollHeight)));
      progress.set(max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0);
      setPast(el.scrollTop > 160);
      if (ref.current) setRows(Math.max(12, Math.floor(ref.current.clientHeight / CELL)));
      else requestAnimationFrame(measure); // the track mounts a frame later; measure it then
      /* a section's marker sits where the lens's centre will be when the
         section's top reaches the reading line (30% down the viewport) */
      setMarks(
        sections.flatMap((s) => {
          const node = document.getElementById(s.id);
          if (!node) return [];
          const top = node.getBoundingClientRect().top + el.scrollTop - el.clientHeight * 0.3;
          return [{ ...s, p: max > 0 ? Math.min(1, Math.max(0, top / max)) : 0 }];
        })
      );
    };
    measure();
    const t = setTimeout(measure, 700);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.map((s) => s.id).join("|")]);

  /* the pointer pushes the rail from anywhere in the gutter, not only on the track */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const box = ref.current;
      if (!box || e.pointerType !== "mouse") return;
      const r = box.getBoundingClientRect();
      const inGutter = e.clientX >= r.left - 60 && e.clientX <= r.left + 280 && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40;
      const next = inGutter ? (e.clientY - r.top) / CELL - 0.5 : null;
      if (next === null && sim.current.hover === null) return;
      sim.current.hover = next;
      runRef.current();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  const runRef = useRef(() => {});

  /* the lens is a fixed 9 rows; its centre maps page progress -> track
     position piecewise through the markers' even positions */
  const thumb = 9;
  const n = marks.length;
  /* a marker's place on the track, 0..1. INDENTED LIST (2026-12-10): a child takes about two thirds of a full name's room, so a group sits tighter than the
     chapters around it and the whole list is shorter. */
  /* THE GROUP OPENS ON ARRIVAL (Margaret, 2026-12-11: "have it so that it animates outwards when you actually get to decisions, and otherwise have it be
     inside decisions"). Away from a group its children are folded onto their parent's line, invisible, and take no room; inside it they slide out to
     their own lines. `open` is set from the current section further down. */
  const [open, setOpen] = useState(-1); // index of the parent whose group is open
  const parentOf = (k: number) => { for (let j = k - 1; j >= 0; j--) { if (marks[j].parent) return j; if (!marks[j].child) return -1; } return -1; };
  /* ALWAYS OUT (Margaret, 2026-12-11, later the same day: "I don't think it needs to expand ... the decisions just stay under decisions ... just leave it the
     indented parts"). The folding stays in the code, switched off, so the list is the same on every study and at every scroll position. */
  const FOLD = false;
  const folded = (k: number) => FOLD && !!marks[k]?.child && parentOf(k) !== open;
  const room = (k: number) => (folded(k) ? 1 : marks[k]?.child ? 0.68 : 1);
  const cum = marks.reduce<number[]>((a, _, k) => { a.push(k === 0 ? 0 : folded(k) ? a[k - 1] : a[k - 1] + (room(k - 1) + room(k)) / 2); return a; }, []);
  const tOf = (i: number) => (n > 1 ? 0.06 + 0.88 * (cum[i] / cum[n - 1]) : 0.5);
  const toTrack = (p: number) => {
    if (n === 0) return p;
    const pts = [{ p: 0, t: 0 }, ...marks.map((m, i) => ({ p: m.p, t: tOf(i) })), { p: 1, t: 1 }];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      if (p <= b.p) return b.p === a.p ? b.t : a.t + ((p - a.p) / (b.p - a.p)) * (b.t - a.t);
    }
    return 1;
  };
  const toPage = (t: number) => {
    if (n === 0) return t;
    const pts = [{ p: 0, t: 0 }, ...marks.map((m, i) => ({ p: m.p, t: tOf(i) })), { p: 1, t: 1 }];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      if (t <= b.t) return b.t === a.t ? b.p : a.p + ((t - a.t) / (b.t - a.t)) * (b.p - a.p);
    }
    return 1;
  };
  const span = Math.max(1, rows - thumb);
  const start = Math.round(span * toTrack(sp));
  const centre = start + (thumb - 1) / 2;
  void frac;
  const activeIdx = (() => {
    let a = -1;
    marks.forEach((m, i) => { if (sp >= m.p - 0.003) a = i; });
    return a;
  })();
  const openNow = activeIdx >= 0 && marks[activeIdx].child ? parentOf(activeIdx) : -1;
  useEffect(() => { setOpen(openNow); }, [openNow]);

  /* THE SPRING CHAIN. Each row: pulled to its target (a bump under the marker, a wider one under the pointer), tied to its neighbours, damped. The marker's
     own position is a looser spring, so it overshoots a little when the page scrolls. The loop stops once everything is at rest. */
  const K = 90, COUPLE = 420, DAMP = 6.5, LENS_K = 120, LENS_DAMP = 8;
  const S = sim.current;
  if (S.x.length !== rows) { S.x = new Float32Array(rows); S.v = new Float32Array(rows); S.lens = centre; S.lensV = 0; }
  S.at = centre;
  const targetOf = (i: number) => Math.exp(-((i - S.lens) ** 2) / 5) * 0.75 + (S.hover === null ? 0 : Math.exp(-((i - S.hover) ** 2) / 12));
  runRef.current = () => {
    if (reduce) { S.lens = S.at; for (let i = 0; i < S.x.length; i++) S.x[i] = targetOf(i); paint((c) => c + 1); return; }
    if (S.raf) return;
    S.last = performance.now();
    const step = (now: number) => {
      const steps = Math.min(4, Math.max(1, Math.round((now - S.last) / 8)));
      S.last = now;
      const dt = 1 / 120, N = S.x.length;
      let energy = 0;
      for (let q = 0; q < steps; q++) {
        S.lensV += (LENS_K * (S.at - S.lens) - LENS_DAMP * S.lensV) * dt;
        S.lens += S.lensV * dt;
        for (let i = 0; i < N; i++) {
          const lap = S.x[Math.max(0, i - 1)] + S.x[Math.min(N - 1, i + 1)] - 2 * S.x[i];
          S.v[i] += (K * (targetOf(i) - S.x[i]) + COUPLE * lap - DAMP * S.v[i]) * dt;
        }
        for (let i = 0; i < N; i++) { S.x[i] += S.v[i] * dt; energy += Math.abs(S.v[i]); }
      }
      paint((c) => c + 1);
      if (energy < 0.02 && Math.abs(S.lensV) < 0.01 && Math.abs(S.at - S.lens) < 0.01) { S.raf = 0; return; }
      S.raf = requestAnimationFrame(step);
    };
    S.raf = requestAnimationFrame(step);
  };
  useEffect(() => { runRef.current(); }, [centre, rows, reduce]);
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);
  const markRow = (k: number) => Math.round(span * tOf(k)) + Math.floor((thumb - 1) / 2);

  const scrollToP = (p: number, smooth: boolean) => {
    const el = document.scrollingElement ?? document.documentElement;
    window.scrollTo({ top: p * (el.scrollHeight - el.clientHeight), behavior: smooth && !reduce ? "smooth" : "auto" });
  };
  const seek = (clientY: number, smooth: boolean) => {
    const box = ref.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const usable = Math.max(1, r.height - thumb * CELL);
    scrollToP(toPage(Math.min(1, Math.max(0, (clientY - r.top - (thumb * CELL) / 2) / usable))), smooth);
  };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const rowAt = (clientY: number) => {
    const box = ref.current;
    return box ? Math.floor((clientY - box.getBoundingClientRect().top) / CELL) : null;
  };

  /* the track always mounts (its ref is what gets measured); it stays
     invisible until the rows are known and the page can scroll, then fades
     in - no first paint with the names bunched at the top (Margaret, 2026-10-21) */
  const ready = rows > 0 && frac < 1;

  return (
    <div
      data-study-rail
      className="fixed bottom-[18vh] left-[calc(var(--inset)-72px)] /* the labels sit 72px in, so they start at --inset, under the nav's text (2026-11-14) */ top-[26vh] z-30 hidden transition-opacity duration-500 lg:block"
      style={{ fontFamily: "var(--font-sky), ui-monospace, Menlo, monospace", opacity: ready ? 1 : 0, pointerEvents: ready ? "auto" : "none" }}
      aria-hidden={!ready}
    >
      {/* the track, with the pointer column to its left */}
      <div
        ref={ref}
        aria-hidden
        className="absolute bottom-0 left-0 top-0 w-[60px] cursor-pointer select-none text-[9px] leading-[9px]"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          drag.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          seek(e.clientY, true);
        }}
        onPointerMove={(e) => {
          if (drag.current) seek(e.clientY, false);
        }}
        onPointerUp={(e) => {
          drag.current = false;
          (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        }}
        onPointerLeave={() => {
          drag.current = false;
        }}
      >
        {Array.from({ length: rows }, (_, i) => {
          const x = S.x[i] ?? 0;
          const near = Math.abs(i - S.lens) < 1.6;
          const mk = marks.findIndex((_, k) => markRow(k) === i), isMark = mk >= 0, small = isMark && !!marks[mk].child;
          const len = Math.min(7, Math.max(1, Math.round((isMark ? (small ? 2 : 3) : 1) + Math.max(0, x) * 4.5))); /* was x7 up to 10 characters: "too tall when you hover, shorten it a little" (2026-12-10) */
          const cls = near ? "text-[var(--study-blue)]" : x > 0.4 ? "text-ink/75" : isMark ? "text-ink/45" : "text-ink/20";
          return (
            <span key={i} className={`block whitespace-pre ${cls}`} style={{ height: CELL }}>
              {(near ? "#" : len > 2 || isMark ? "~" : "-").repeat(len)}
            </span>
          );
        })}
      {/* back to the top, centred on the track's axis (half the 11-cell field) */}
      <button
        type="button"
        onClick={() => scrollToP(0, true)}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label="Back to top"
        tabIndex={past ? 0 : -1}
        aria-hidden={!past}
        className="absolute -bottom-[40px] grid h-[28px] w-[28px] -translate-x-1/2 place-items-center rounded-full border border-black/[0.12] bg-white/90 text-ink/60 shadow-[0_6px_16px_rgba(0,0,0,0.08)] backdrop-blur transition-[opacity,color,transform] duration-500 hover:text-ink"
        style={{ left: 14, fontSize: 9, opacity: past ? 1 : 0, transform: `translate(-50%, ${past ? 0 : 8}px)`, pointerEvents: past ? "auto" : "none" }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      </div>

      {/* section names beside the track, fanned evenly down it at their markers */}
      <div className="absolute bottom-0 left-[72px] top-0 w-[120px]">
        {marks.map((m, i) => {
          /* a parent is also current while one of its children is */
          const on = i === activeIdx || (!!m.parent && activeIdx > i && marks.slice(i + 1, activeIdx + 1).every((c) => c.child));
          return (
            <button
              key={m.id + (m.parent ? "-group" : "")}
              type="button"
              onClick={() => scrollToP(m.p, true)}
              tabIndex={folded(i) ? -1 : undefined}
              aria-hidden={folded(i) || undefined}
              className={`absolute left-0 block whitespace-nowrap font-body transition-[color,top,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1.2,0.36,1)] ${folded(i) ? "pointer-events-none opacity-0" : "opacity-100"} ${m.child ? "pl-[14px] text-[13px]" : "text-body"} ${on ? "text-ink" : m.child ? "text-ink/40 hover:text-ink" : "text-ink/50 hover:text-ink"}`}
              /* placed by CSS from the track's own height, so the names are fanned from
                 the very first paint rather than after the rows are measured; this is
                 the same row the marker lands on: t * (H - lens) + half a lens */
              style={{ top: `calc(${tOf(i)} * (100% - ${thumb * CELL}px) + ${Math.floor((thumb - 1) / 2) * CELL + CELL / 2}px)`, transform: `translate(${(6 * Math.max(0, S.x[markRow(i)] ?? 0)).toFixed(2)}px, -50%)` /* the word rides its row's spring */ }}
            >
              {/* the section you are in sits 6px further out (Margaret, 2026-12-10: "I do still want the section you're on to be pushed slightly outward") */}
              <span className="block transition-transform duration-300" style={{ transform: `translateX(${i === activeIdx ? 6 : 0}px)` }}>{m.name}</span>
            </button>
          );
        })}
      </div>

    </div>
  );
}
