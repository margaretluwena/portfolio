"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import PhoneFrame from "@/components/works/PhoneFrame";
import { setCursorBubble } from "@/components/providers/CursorBubble";
import { works } from "@/lib/works";

/*
  Annotations for the solution screens, second round (Margaret, 2026-12-10).
  The first four concepts (leader lines, brackets, a lens, a veil) were
  dropped: she liked none of them, and they were drawn on white while the
  study's phones stand on the wall photograph. Her direction:

    - the phones are on the study's stage, in the study's phone mockup
    - each annotation is a POP-UP, a surface of its own, because a line of
      characters has no standing against a photograph
    - the NUMBERS fade in one by one as the phones scroll into view, and a
      note opens only while its number is hovered (or tapped), so the stage
      is never crowded. Until the first note has been opened, the site's
      own cursor pill (the one over the dog) rides beside the mouse
      whenever it is near the visual or the page is scrolling past it, and
      says "Hover over to see my notes".
    - each visual has a switch that takes its annotations away.
    - an open note can be dragged anywhere inside its visual, and stays
      where it was put.
    - the card simply appears; its WORDS load in the way the site's ASCII
      does, each letter a flickering sky glyph that settles into the text,
      every time the note is opened.
      (A first version flickered and shook the whole card; she cut both
      the same day.)

  One behaviour, three surfaces to compare for hierarchy against the wall.
  PROTOTYPE ONLY; nothing here is used by the study. The four notes are
  placeholder copy read off the screens (see NOTES); the reasoning is
  Margaret's to write.
*/

const CELL = 9;
const GLYPHS = [".", ":", "-", "=", "+", "x", "#"];
const hash = (a: number, b: number) => (((Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0) % 1000) / 1000;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/* every character in a 9px square cell, like the minimap's rows */
const MONO: CSSProperties = {
  fontFamily: "var(--font-sky), ui-monospace, Menlo, monospace",
  fontSize: CELL,
  lineHeight: `${CELL}px`,
  letterSpacing: `calc(${CELL}px - 1ch)`,
  whiteSpace: "pre",
};

/* PLACEHOLDER COPY (2026-12-10, at Margaret's request): each note below is
   a reading of the screen, an inference about the thinking behind it, and
   not her reasoning. It is written the way she wants the real ones to
   read, as the design reason in her voice ("the books are the same format
   to reduce cognitive load"), so the pop-ups can be judged with real
   sentences in them. She rewrites or replaces every one before any of it
   goes into the study.
   item: which picture on the stage the note belongs to. at: the point it
   is about, in % of that picture (of the screen, inside a phone). */
type Note = { n: number; item: number; title: string; body: string; at: [number, number] };
/* frame: drawn inside the phone mockup. ratio: height over width. */
type Item = { src: string; alt: string; frame: boolean; ratio: number };
type Scene = { h: number; items: Item[]; notes: Note[] };
const PHONE = 902 / 430;
const LIBRARY: Scene = {
  h: 190 * PHONE,
  items: [
    { src: "/images/mark/library-categories.png", alt: "The Mark library that shipped: the Categories tab, categories as covers in a two-column grid", frame: true, ratio: PHONE },
    { src: "/images/mark/library-books.png", alt: "The Mark library that shipped: the Books tab, every line filed under its book", frame: true, ratio: PHONE },
  ],
  notes: [
    { n: 1, item: 0, title: "Categories get covers", body: "I gave every category a cover, so you recognise it at a glance, the way you spot a book on a shelf.", at: [25, 30] },
    { n: 2, item: 0, title: "Two columns", body: "Two across keeps every cover large enough to recognise, and the cut-off row shows there is more to scroll.", at: [50, 51.2] },
    { n: 3, item: 1, title: "One format for both tabs", body: "Books use the same grid as categories to reduce cognitive load: you learn one layout and use it everywhere.", at: [74, 32] },
    { n: 4, item: 1, title: "Note counts up front", body: "The count under each cover shows where your notes are before you open anything.", at: [58, 81.6] },
  ],
};
/* three phones: 55px of wall is left on each side, so no card fits on the wall */
const EXPLORED: Scene = {
  h: 190 * PHONE,
  items: [
    { src: "/images/mark/explore-library-recent.png", alt: "An early Notes screen: the latest line, then a grid of categories", frame: true, ratio: PHONE },
    { src: "/images/mark/explore-library-category.png", alt: "An early structure: one category opened as a list of lines", frame: true, ratio: PHONE },
    { src: "/images/mark/explore-library-grid-filled.png", alt: "An early structure: categories as a grid of cover cards", frame: true, ratio: PHONE },
  ],
  notes: [
    { n: 1, item: 0, title: "The latest line first", body: "I opened on the newest line, so the thing you just marked is the first thing you see.", at: [50, 25] },
    { n: 2, item: 1, title: "A category as a list", body: "Opened, a category became a plain list of lines, which read well but pushed the books out of sight.", at: [30, 48] },
    { n: 3, item: 2, title: "Covers carry the screen", body: "Here the covers do all the work with no list beside them, which is the structure I kept and refined.", at: [50, 44] },
  ],
};
/* the share cards: cut-outs with no phone around them, filling the stage */
const SHARED: Scene = {
  h: 300,
  items: [
    { src: "/images/mark/flip/style-envelope.webp", alt: "Share style one: the quote on paper, signed, in a yellow envelope", frame: false, ratio: 640 / 451 },
    { src: "/images/mark/flip/style-postcard.png", alt: "Share style two: a postcard, the quote on the back with a stamp and postmark", frame: false, ratio: 640 / 457 },
    { src: "/images/mark/flip/style-sticky-tight.png", alt: "Share style three: a yellow sticky note, the quote circled in blue", frame: false, ratio: 640 / 315 },
  ],
  notes: [
    { n: 1, item: 0, title: "Signed, sealed, shared", body: "A line you love deserves an envelope. The quote sits on real paper with your signature, so sharing it feels like posting a letter.", at: [50, 30] },
    { n: 2, item: 1, title: "Wish you were reading", body: "A stamp, a postmark and lines for an address, so the quote arrives like a postcard sent from inside the book.", at: [72, 62] },
    { n: 3, item: 2, title: "Circled in pen", body: "A wobbly blue pen around the line, the way you would mark the page if nobody had told you not to write in books.", at: [50, 20] },
  ],
};
const HINT = "Hover over to see my notes";

/* The cursor pill teaches a thing once. After a number has been pressed
   the "Press to pin" pill does not show again, and after the notes switch
   has been pressed its "Hide notes" pill does not show again, on any
   visual, until the page is loaded afresh (Margaret, 2026-12-10). A first
   version remembered it across visits, which meant she never saw the pill
   again herself; that stored flag is cleared on arrival. */
type Learnt = { pin: boolean; toggle: boolean; hint: boolean };
let learnt: Learnt = { pin: false, toggle: false, hint: false };
const NOTHING: Learnt = learnt;
const watchers = new Set<() => void>();
const learn = (k: keyof Learnt) => {
  if (learnt[k]) return;
  learnt = { ...learnt, [k]: true };
  watchers.forEach((f) => f());
};
const recall = () => { try { window.localStorage.removeItem("annotation-hints-learnt"); } catch { /* nothing stored */ } };
const useLearnt = () => useSyncExternalStore((f) => { watchers.add(f); return () => { watchers.delete(f); }; }, () => learnt, () => NOTHING);

type Surface = "paper" | "ink" | "glass";
const SURFACES: Record<Surface, { card: CSSProperties; title: string; need: string; num: string; glyph: string }> = {
  paper: {
    card: { background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,0.18), 0 14px 30px rgba(0,0,0,0.24)" },
    title: "#000", need: "rgba(0,0,0,0.62)", num: "var(--study-blue)", glyph: "var(--study-blue)",
  },
  ink: {
    card: { background: "#141416", boxShadow: "0 1px 2px rgba(0,0,0,0.3), 0 14px 30px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(255,255,255,0.1)" },
    title: "#fff", need: "rgba(255,255,255,0.68)", num: "#fff", glyph: "#fff",
  },
  glass: {
    card: { background: "rgba(255,255,255,0.6)", backdropFilter: "blur(16px) saturate(1.2)", WebkitBackdropFilter: "blur(16px) saturate(1.2)", boxShadow: "0 1px 2px rgba(0,0,0,0.12), 0 14px 30px rgba(0,0,0,0.2), inset 0 0 0 1px rgba(255,255,255,0.65)" },
    title: "#000", need: "rgba(0,0,0,0.68)", num: "var(--study-blue)", glyph: "#fff",
  },
};

/* 0 to 1 each time a pop-up opens: the clock its words load in on. It
   runs on an interval, with a timeout to finish it, because the Claude
   desktop browser pane throttles timers and animation frames. */
function useLoad(open: boolean, reduce: boolean, ms = 480) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!open) { setP(0); return; }
    if (reduce) { setP(1); return; }
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const v = Math.min(1, (performance.now() - t0) / ms);
      setP(v);
      if (v >= 1) window.clearInterval(id);
    }, 40);
    const end = window.setTimeout(() => setP(1), ms + 400);
    return () => { window.clearInterval(id); window.clearTimeout(end); };
  }, [open, reduce, ms]);
  return p;
}

type Bound = { onPointerEnter: () => void; onPointerLeave: () => void; onClick: () => void; onFocus?: () => void; onBlur?: () => void };

/* a line of text that loads in the way the site's ASCII does: every letter
   starts as one of the sky's glyphs, flickering, and the letters settle
   into the words from the left with a ragged edge. The real letter is
   always in the layout (transparent until it settles) with its glyph laid
   over it, so nothing reflows while it loads. */
function Scramble({ text, p, seed, glyph }: { text: string; p: number; seed: number; glyph: string }) {
  if (p >= 1) return <>{text}</>;
  const frame = Math.floor(p * 18);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {Array.from(text).map((ch, i) => {
          if (ch === " ") return " ";
          const settled = p > (i / text.length) * 0.68 + hash(i * 13, seed) * 0.26;
          if (settled) return <span key={i}>{ch}</span>;
          return (
            <span key={i} className="relative" style={{ color: "transparent" }}>
              {ch}
              <span className="absolute inset-0 grid place-items-center" style={{ fontFamily: MONO.fontFamily, fontSize: CELL, lineHeight: 1, letterSpacing: 0, color: glyph }}>
                {GLYPHS[Math.floor(hash(i * 7 + seed, frame) * GLYPHS.length)]}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}

/* the pop-up: the card itself simply appears, with no flicker and no
   movement; the load-in belongs to its words (Margaret, 2026-12-10: "get
   rid of the shake", and the glitch is "for the text not the box"). */
type Drag = { onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void; onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => void; onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => void; onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => void };
function PopUp({ note, surface, p, dim, style, bind, anchor, drag, pinned, onUnpin }: { note: Note; surface: Surface; p: number; dim: boolean; style?: CSSProperties; bind?: Pick<Bound, "onPointerEnter" | "onPointerLeave">; anchor?: (el: HTMLDivElement | null) => void; drag?: Drag; pinned?: boolean; onUnpin?: () => void }) {
  const S = SURFACES[surface];
  return (
    <div ref={anchor} {...bind} {...drag} className={drag ? "cursor-grab touch-none select-none active:cursor-grabbing" : "cursor-default"} style={{ transition: "opacity 200ms", ...style, opacity: p === 0 ? 0 : dim ? 0.55 : 1 }}>
      <div className="rounded-[8px] px-[11px] py-[10px]" style={S.card}>
        <div className="flex items-center justify-between" style={{ height: 11 }}>
          <p style={{ ...MONO, color: S.num }}>[{note.n}]</p>
          {/* pinned: a pushpin in the card's corner, which also lets it go */}
          {pinned && (
            <button type="button" aria-label={`Unpin note ${note.n}`} onPointerDown={(e) => e.stopPropagation()} onClick={onUnpin} className="-mr-[3px] grid h-[16px] w-[16px] cursor-pointer place-items-center rounded-[3px]" style={{ color: S.num }}>
              <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7.2 1.2l3.6 3.6-1.4.5-1.7 1.7.2 2.3-1 1L4.3 7.7 1.7 5.1l1-1 2.3.2L6.7 2.6z" />
                <path d="M4.3 7.7L1.4 10.6" fill="none" />
              </svg>
            </button>
          )}
        </div>
        <p className="study-small mt-[5px]" style={{ color: S.title, fontWeight: 500 }}><Scramble text={note.title} p={p} seed={note.n} glyph={S.glyph} /></p>
        <p className="study-small mt-[4px]" style={{ color: S.need }}><Scramble text={note.body} p={clamp((p - 0.15) / 0.85)} seed={note.n + 40} glyph={S.glyph} /></p>
      </div>
    </div>
  );
}

/* where a note's pin sits on its picture. Inside a phone the screen is 3.29% of the frame's width in from every side (the band, then the bezel). */
const pinAt = (note: Note, frame: boolean, w: number, h: number) => {
  const inset = frame ? w * 0.0329 : 0;
  return { x: inset + (note.at[0] / 100) * (w - 2 * inset), y: inset + (note.at[1] / 100) * (h - 2 * inset) };
};

type Vec = { x: number; y: number };
const ZERO: Vec = { x: 0, y: 0 };
/* one annotation: the number on its picture and, while it is hovered or pinned, its pop-up.
   right: the card opens to the right of the picture, otherwise to the left.
   off: where the reader has dragged the card to, on or a little past the visual (bounds).
   push: how far the stage has moved it aside so that no two open notes overlap. */
function Annotated({ note, surface, frame, w, h, right, stacked, reduce, shown, open, pinned, teach, bind, bounds, off, setOff, push, register }: { note: Note; surface: Surface; frame: boolean; w: number; h: number; right: boolean; stacked: boolean; reduce: boolean; shown: boolean; open: boolean; pinned: boolean; teach: boolean; bind: Bound; bounds: RefObject<HTMLDivElement | null>; off: Vec; setOff: (v: Vec, dragging: boolean) => void; push: Vec; register: (el: HTMLDivElement | null) => void }) {
  /* the words load in every time the note is opened (Margaret, 2026-12-10, after trying once only) */
  const p = useLoad(open, reduce);
  const card = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const last = useRef<Vec>(off);
  const grab = useRef<{ cx: number; cy: number; ox: number; oy: number; minX: number; maxX: number; minY: number; maxY: number; z: number } | null>(null);
  const { x, y } = pinAt(note, frame, w, h);
  const W = 150, GAP = 10, top = note.at[1] < 55;
  const drag: Drag = {
    onPointerDown: (e) => {
      const c = card.current, b = bounds.current;
      if (!c || !b) return;
      const r = c.getBoundingClientRect(), s = b.getBoundingClientRect();
      /* how far the card may travel, in window px. It is NOT held inside the visual: a note that opens over the
         edge used to jump inside the moment it was grabbed (Margaret, 2026-12-10). It may go a card's width past
         the sides and a little past the top and bottom, so it can never be lost, and where it starts is always allowed. */
      const z = s.width / b.offsetWidth || 1, OUT_X = 170, OUT_Y = 60;
      grab.current = { cx: e.clientX, cy: e.clientY, ox: off.x + push.x, oy: off.y + push.y, minX: Math.min(0, s.left - OUT_X * z - r.left), maxX: Math.max(0, s.right + OUT_X * z - r.right), minY: Math.min(0, s.top - OUT_Y * z - r.top), maxY: Math.max(0, s.bottom + OUT_Y * z - r.bottom), z };
      setDragging(true);
      last.current = { x: off.x + push.x, y: off.y + push.y }; // where it has been pushed to becomes where it is
      setOff(last.current, true);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    },
    onPointerMove: (e) => {
      const g = grab.current;
      if (!g) return;
      const within = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
      last.current = { x: g.ox + within(e.clientX - g.cx, g.minX, g.maxX) / g.z, y: g.oy + within(e.clientY - g.cy, g.minY, g.maxY) / g.z };
      setOff(last.current, true);
    },
    /* let go where it now is (last), not where it was when this handler was made */
    onPointerUp: () => { if (!grab.current) return; grab.current = null; setDragging(false); setOff(last.current, false); },
    onPointerCancel: () => { if (!grab.current) return; grab.current = null; setDragging(false); setOff(last.current, false); },
  };
  return (
    <>
      <button
        type="button"
        aria-label={`Note ${note.n}: ${note.title}`}
        aria-expanded={open}
        aria-pressed={pinned}
        data-pin
        data-bubble={teach && !pinned ? "Press to pin" : undefined}
        tabIndex={shown ? 0 : -1}
        {...bind}
        className="group absolute z-20 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none"
        /* the button is a 38px hit area around the 18px number, so the note opens before the mouse is exactly on it */
        style={{ left: x, top: y, width: 38, height: 38, opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none", transition: reduce ? "none" : "opacity 500ms" }}
      >
        <span className="grid place-items-center rounded-full group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-white" style={{ width: 18, height: 18, background: open ? "var(--study-blue)" : "#fff", color: open ? "#fff" : "var(--study-blue)", /* pinned: a second ring around the filled number, like a pin's head */
          boxShadow: pinned ? "0 0 0 1.5px var(--study-blue), 0 0 0 3.5px #fff, 0 0 0 5px var(--study-blue), 0 2px 6px rgba(0,0,0,0.3)" : "0 0 0 1.5px var(--study-blue), 0 2px 6px rgba(0,0,0,0.3)", fontFamily: MONO.fontFamily, fontSize: 9, lineHeight: 1, transition: reduce ? "none" : "background-color 200ms, color 200ms, box-shadow 200ms" }}>
          {note.n}
        </span>
      </button>
      {open && shown && !stacked && (
        <PopUp anchor={(el) => { card.current = el; register(el); }} note={note} surface={surface} p={p} dim={false} pinned={pinned} onUnpin={bind.onClick} bind={{ onPointerEnter: bind.onPointerEnter, onPointerLeave: bind.onPointerLeave }} drag={drag} style={{ position: "absolute", zIndex: dragging ? 32 : 30, width: W, left: right ? w + GAP : -(W + GAP), ...(top ? { top: y - 18 } : { bottom: h - y - 18 }), transform: `translate(${off.x + push.x}px, ${off.y + push.y}px)`, transition: `opacity 200ms${dragging || reduce ? "" : ", transform 380ms cubic-bezier(0.22, 1, 0.36, 1)"}` }} />
      )}
    </>
  );
}

/* the phone layout's open note, in the slot under the pictures */
function SlotNote({ note, surface, reduce }: { note: Note; surface: Surface; reduce: boolean }) {
  const p = useLoad(true, reduce);
  return <PopUp note={note} surface={surface} p={p} dim={false} />;
}

/* The numbers fade in one by one once the pictures reach the reading line
   (70% down the window), and nothing opens by itself: a note shows only
   while its number is hovered, focused or tapped (Margaret, 2026-12-10).
   Until the first note has been opened the site's cursor pill (the one
   that says "Pet me" over the dog) rides beside the mouse with the hint,
   whenever the mouse is within 80px of the stage or the page is scrolling
   past it. A switch in the stage's corner takes the annotations away for
   that visual. Leaving a number closes its note after a beat, so the
   mouse can cross to the card and drag it. PRESSING a number pins its
   note: it stays open, through scrolling too, until the number or the
   card's pin is pressed again, and any number of notes can be pinned. Triggers read the scroll position and run on
   intervals because the Claude desktop browser pane throttles observers
   and frames.
   WHERE A CARD OPENS: beside its picture, on the outer side for the first
   and last pictures and on the pin's nearer side for one in the middle.
   With two phones that lands on the wall. With three phones or the share
   cards there is no wall wide enough, so the card comes out over the
   stage's edge or over the neighbouring picture; it is a layer above the
   stage, never something the stage has to make room for. */
function Stage({ scene, surface, stacked, reduce }: { scene: Scene; surface: Surface; stacked: boolean; reduce: boolean }) {
  const { items, notes } = scene;
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const scrolled = useRef(-1e9);
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  /* the notes that were pressed open: they stay, through scrolling too, until pressed again */
  const [held, setHeld] = useState<number[]>([]);
  const [seen, setSeen] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [on, setOn] = useState(true);
  const know = useLearnt();
  useEffect(recall, []);
  const [offs, setOffs] = useState<Record<number, Vec>>({});
  const [pushes, setPushes] = useState<Record<number, Vec>>({});
  const [dragged, setDragged] = useState<number | null>(null);
  const cards = useRef(new Map<number, HTMLDivElement>());
  const leave = useRef(0);
  /* beside each other at the scene's height; in the phone layout, shrunk together to the 311px inside the stage */
  const gap = stacked ? (items.length > 2 ? 8 : 11) : 40;
  const natural = items.map((it) => scene.h / it.ratio);
  const k = stacked ? Math.min(1, (311 - gap * (items.length - 1)) / natural.reduce((a, b) => a + b, 0)) : 1;
  const widths = natural.map((w) => w * k), rowW = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);

  useEffect(() => {
    const place = () => {
      const el = stage.current, m = mouse.current;
      if (!el || !m) return setHintOn(false);
      const r = el.getBoundingClientRect(), mid = window.innerHeight / 2;
      const near = m.x >= r.left - 80 && m.x <= r.right + 80 && m.y >= r.top - 80 && m.y <= r.bottom + 80;
      const passing = performance.now() - scrolled.current < 1200 && r.top < mid && r.bottom > mid;
      setHintOn(near || passing);
    };
    const onScroll = () => {
      const el = row.current;
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.7) setStarted(true);
      scrolled.current = performance.now();
      place();
      window.setTimeout(place, 1250);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current = { x: e.clientX, y: e.clientY };
      place();
    };
    const el = row.current;
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.7) setStarted(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); window.removeEventListener("pointermove", onMove); };
  }, []);

  /* one number at a time, 280ms apart */
  const count = notes.length;
  useEffect(() => {
    if (!started) return;
    if (reduce) { setShown(count); return; }
    setShown(1);
    const id = window.setInterval(() => setShown((v) => { if (v + 1 >= count) window.clearInterval(id); return Math.min(count, v + 1); }), 280);
    const end = window.setTimeout(() => setShown(count), 280 * count + 600);
    return () => { window.clearInterval(id); window.clearTimeout(end); };
  }, [started, reduce, count]);

  const isOpen = (n: number) => on && (hover === n || held.includes(n));
  const openNote = on ? notes.find((n) => n.n === (hover ?? held[held.length - 1])) : undefined;
  const bind = (n: number): Bound => ({
    onPointerEnter: () => { window.clearTimeout(leave.current); setHover(n); setSeen(true); learn("hint"); },
    onPointerLeave: () => { window.clearTimeout(leave.current); leave.current = window.setTimeout(() => setHover((v) => (v === n ? null : v)), 220); },
    onClick: () => { setHeld((v) => (v.includes(n) ? v.filter((m) => m !== n) : [...v, n])); setSeen(true); learn("pin"); },
    onFocus: () => { setHover(n); setSeen(true); },
    /* only ever closes its OWN note: pressing a second number blurs the first, and when that blur closed whatever was
       hovered, the note being pressed vanished and loaded in again (the flicker Margaret saw on pinning) */
    onBlur: () => setHover((v) => (v === n ? null : v)),
  });
  /* NO TWO OPEN NOTES OVERLAP: whenever the open set or a dragged position
     changes, every open card is laid out again from where it wants to be,
     and any pair closer than 8px is moved apart along the shorter way out.
     The dragged card holds still and the rest give way; the numbers are
     fixed obstacles too; the move is a CSS transition, so a note is seen being
     pushed aside, and slides back when the other one goes. Sizes come from
     offsetWidth and offsetTop, which a transition in flight does not bend. */
  const openKey = on ? notes.filter((n) => isOpen(n.n)).map((n) => n.n).join(",") : "";
  useLayoutEffect(() => {
    const ids = openKey ? openKey.split(",").map(Number) : [];
    const boxes = ids.flatMap((n) => {
      const el = cards.current.get(n), it = el?.offsetParent as HTMLElement | null;
      if (!el || !it) return [];
      const o = offs[n] ?? { x: 0, y: 0 };
      return [{ n, x: it.offsetLeft + el.offsetLeft + o.x, y: it.offsetTop + el.offsetTop + o.y, w: el.offsetWidth, h: el.offsetHeight, px: 0, py: 0, fixed: n === dragged }];
    });
    /* the numbers are rocks: a card never rests on one, or the note under it could not be pressed
       (she pinned the postcard's note and could not reach the sticky note's number) */
    if (boxes.length) stage.current?.querySelectorAll<HTMLElement>("[data-pin]").forEach((el) => {
      const it = el.offsetParent as HTMLElement | null;
      if (it) boxes.push({ n: -1, x: it.offsetLeft + el.offsetLeft - 13, y: it.offsetTop + el.offsetTop - 13, w: 26, h: 26, px: 0, py: 0, fixed: true });
    });
    const M = 8;
    for (let pass = 0; pass < 40; pass++) {
      let moved = false;
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        const ox = Math.min(a.x + a.px + a.w, b.x + b.px + b.w) - Math.max(a.x + a.px, b.x + b.px) + M;
        const oy = Math.min(a.y + a.py + a.h, b.y + b.py + b.h) - Math.max(a.y + a.py, b.y + b.py) + M;
        if (ox <= 0 || oy <= 0 || (a.fixed && b.fixed)) continue;
        moved = true;
        const alongX = ox < oy, d = alongX ? ox : oy;
        const dir = (alongX ? b.x + b.px + b.w / 2 - (a.x + a.px + a.w / 2) : b.y + b.py + b.h / 2 - (a.y + a.py + a.h / 2)) >= 0 ? 1 : -1;
        /* a rock or the dragged card never moves; two free cards share the move. Where the mouse is must NOT change this:
           when the hovered card was made to hold still, hovering re-laid the cards, the card slid from under the mouse,
           the hover ended, and it slid back, over and over (the bouncing Margaret saw) */
        const sa = a.fixed ? 0 : b.fixed ? 1 : 0.5, sb = 1 - sa;
        if (alongX) { a.px -= dir * d * sa; b.px += dir * d * sb; } else { a.py -= dir * d * sa; b.py += dir * d * sb; }
      }
      if (!moved) break;
    }
    const next: Record<number, Vec> = {};
    for (const b of boxes) if (b.n > 0 && (Math.abs(b.px) > 0.5 || Math.abs(b.py) > 0.5)) next[b.n] = { x: b.px, y: b.py };
    setPushes((prev) => {
      const keys = new Set([...Object.keys(prev), ...Object.keys(next)].map(Number));
      for (const k of keys) if (Math.abs((prev[k]?.x ?? 0) - (next[k]?.x ?? 0)) > 0.5 || Math.abs((prev[k]?.y ?? 0) - (next[k]?.y ?? 0)) > 0.5) return next;
      return prev;
    });
  }, [openKey, offs, dragged, shown, stacked]);

  /* the hover hint shows ONCE for the whole page (Margaret, 2026-12-10): the first visual it appears on is the last */
  const wantHint = on && shown > 0 && !seen && !know.hint && hover === null && held.length === 0;
  /* the hint is the site's own cursor pill; only this stage's switch-off clears what it switched on */
  const pill = wantHint && hintOn && !stacked;
  useEffect(() => {
    if (!pill) return;
    setCursorBubble(HINT);
    /* when it goes, because a note was opened or the mouse moved on, it has had its one showing */
    return () => { setCursorBubble(null); learn("hint"); };
  }, [pill]);
  return (
    <div ref={stage} className={`study-stage relative rounded-[6px] ${stacked ? "px-4 py-8" : "px-8 py-16"}`} style={{ width: stacked ? 343 : 760 }}>
      {/* the notes switch: a 22px note icon, struck through when the notes are off; the cursor pill names what a click does.
          A rounded square, 4px, so it sits in the stage's 6px corner as a smaller version of the same shape (a circle fought the corner) */}
      <button
        type="button"
        aria-pressed={on}
        aria-label={on ? "Hide notes" : "Show notes"}
        data-bubble={know.toggle ? undefined : on ? "Hide notes" : "Show notes"}
        onClick={() => { setOn((v) => !v); setHeld([]); setHover(null); setOffs({}); /* dragged notes go back to where they started (Margaret, 2026-12-10) */ learn("toggle"); }}
        className="absolute right-[8px] top-[8px] z-40 grid h-[22px] w-[22px] place-items-center rounded-[4px] bg-white/90 shadow-[0_1px_5px_rgba(0,0,0,0.16)] transition-opacity hover:opacity-100"
        style={{ color: on ? "var(--study-blue)" : "rgba(0,0,0,0.45)", opacity: on ? 1 : 0.8 }}
      >
        <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          {/* a sticky note with a folded corner and two written lines */}
          <path d="M2 1.5h8v5.5L7 10.5H2z" />
          <path d="M10 7H7v3.5" />
          <path d="M4 4h4M4 6h2" />
          {!on && <path d="M1 11L11 1" stroke="currentColor" strokeWidth="1.3" />}
        </svg>
      </button>
      <div ref={row} className="mx-auto flex items-end" style={{ width: rowW, gap }}>
        {items.map((it, i) => {
          const w = widths[i], h = w * it.ratio;
          return (
            <div key={it.src} className="relative shrink-0" style={{ width: w, height: h }}>
              {it.frame ? (
                <PhoneFrame className="w-full">
                  <Image src={it.src} alt={it.alt} width={402} height={874} sizes="190px" className="absolute inset-0 h-full w-full object-cover object-top" />
                </PhoneFrame>
              ) : (
                <Image src={it.src} alt={it.alt} width={Math.round(w * 2)} height={Math.round(h * 2)} sizes="300px" className="h-full w-full" style={{ filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.22))" }} />
              )}
              {notes.map((note, j) => note.item === i && (
                <Annotated key={note.n} note={note} surface={surface} frame={it.frame} w={w} h={h} right={i === 0 ? false : i === items.length - 1 ? true : note.at[0] >= 50} stacked={stacked} reduce={reduce} shown={on && j < shown} open={isOpen(note.n)} pinned={on && held.includes(note.n)} teach={!know.pin} bind={bind(note.n)} bounds={stage} off={offs[note.n] ?? ZERO} setOff={(v, d) => { setOffs((o) => ({ ...o, [note.n]: v })); setDragged(d ? note.n : null); }} push={pushes[note.n] ?? ZERO} register={(el) => { if (el) cards.current.set(note.n, el); else cards.current.delete(note.n); }} />
              ))}
            </div>
          );
        })}
      </div>
      {/* in the phone layout a tapped note opens in one slot under the pictures, and the hint, reworded for a tap, waits there until then */}
      {stacked && (
        <div className="mx-auto" style={{ minHeight: 16 + 104, width: 311, paddingTop: 16 }}>
          {openNote ? <SlotNote key={openNote.n} note={openNote} surface={surface} reduce={reduce} /> : (
            <p className="mx-auto w-max rounded-full border border-black/[0.06] bg-white px-[14px] py-[7px] text-[13px] leading-none text-ink shadow-[0_6px_22px_rgba(0,0,0,0.14)]" style={{ opacity: wantHint ? 1 : 0, transition: reduce ? "none" : "opacity 300ms" }}>{HINT.replace("Hover over", "Tap")}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* a figure at its own size, scaled down when its column is narrower than it (the Claude desktop browser pane is about 630px wide) */
function Fit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [h, setH] = useState<number | undefined>(undefined);
  useEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const f = () => {
      const s = Math.min(1, o.clientWidth / Math.max(1, i.offsetWidth));
      setK(s);
      setH(i.offsetHeight * s);
    };
    f();
    const ro = new ResizeObserver(f);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="w-full" style={{ height: h }}>
      <div ref={inner} style={{ position: "relative", left: "50%", width: "max-content", transform: `translateX(-50%) scale(${k})`, transformOrigin: "top center" }}>
        {children}
      </div>
    </div>
  );
}

/* paper is the chosen surface (Margaret, 2026-12-10); ink and glass were compared and dropped */
const VARIANTS: { id: string; surface: Surface; scene: Scene; name: string; idea: string }[] = [
  { id: "A", surface: "paper", scene: LIBRARY, name: "Two phones", idea: "There is wall on both sides, so each note opens on the wall beside its phone." },
  { id: "B", surface: "paper", scene: EXPLORED, name: "Three phones", idea: "Three phones leave 55px of wall on each side, so no card fits on the wall: the outer phones' notes come out over the stage's edge, and the middle phone's note opens over its neighbour." },
  { id: "C", surface: "paper", scene: SHARED, name: "The share cards", idea: "The share cards fill the stage with no phone around them, so every note opens over a neighbouring card or over the edge, as a layer above the stage." },
];

const BEHAVIOUR: [string, string][] = [
  ["Scroll", "When the phones reach the reading line the numbers fade in one by one, and nothing else opens by itself, so the screens stay clear."],
  ["Hover", "Hovering a number opens its note. Its words load in as flickering glyphs that settle into the text in about half a second, every time it opens. The number answers from a little way off: its hover area is 38px across, twice the dot."],
  ["Pills, once", "The cursor pill says Press to pin over a number until a number has been pressed once, and Hide notes over the corner switch until that has been pressed once; after that neither shows again, on any visual, until the page is reloaded."],
  ["Hint", "Until the first note has been opened, the same white pill that says Pet me over the dog rides beside the mouse whenever it is near the visual or the page is scrolling past it, and it says: Hover over to see my notes."],
  ["Pin", "Pressing a number pins its note: the number gains a second ring, a pushpin appears in the card's corner, and the note stays open while the page scrolls, until the number or the pushpin is pressed again. Several notes can be pinned at once, and open notes never overlap: one that would land on another pushes it aside, and it slides back when there is room again."],
  ["Move", "An open note can be dragged anywhere on its visual, and up to a card's width past its edges, and stays where it was put. No line joins a number to its note; the number fills in while its note is open."],
  ["Switch", "A small note icon on a rounded square in the corner of each visual takes that visual's numbers and notes away, and is struck through while they are off."],
  ["Tight stages", "Where there is no wall beside the picture (three phones, the share cards) the card opens over the stage's edge or over the neighbouring picture, as a layer above the stage. B and C show it."],
  ["Phone", "A tap opens a note in one slot under the pictures, and the hint waits in that slot, reworded for a tap, until then."],
  ["Reduced motion", "The numbers and the words appear in place with no fade and no flicker."],
];

export default function Annotations() {
  const system = useReducedMotion();
  const [still, setStill] = useState(false);
  const [phone, setPhone] = useState(false);
  const [run, setRun] = useState(0);
  const reduce = !!system || still;
  const accent = works.find((w) => w.slug === "mark")?.accent;
  const pill = (on: boolean) => `rounded-full border px-[12px] py-[6px] text-label uppercase transition-colors ${on ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink/70 hover:text-ink"}`;

  return (
    <div style={{ position: "relative", zIndex: 5, minHeight: "100vh", background: "#fff", padding: "120px 5vw 50vh", ...(accent ? ({ "--study-blue": accent } as CSSProperties) : null) }}>
      <header className="mx-auto mb-10 max-w-[760px] space-y-4">
        <h1 className="study-title text-ink">Pop-up annotations on the stage</h1>
        <p className="study-body text-ink/70">
          The phones stand on the study&rsquo;s wall in the study&rsquo;s mockup, and each annotation is a pop-up whose words load in as the page scrolls, shown here on the paper card she chose, on three kinds of visual. The notes are placeholder copy read off the screens, for Margaret to replace with her own reasoning.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setRun((v) => v + 1)} className={pill(false)}>Replay</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone((v) => !v)} className={pill(phone)}>Phone layout</button>
          <button type="button" aria-pressed={still} onClick={() => setStill((v) => !v)} className={pill(still)}>Reduced motion</button>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-black/[0.08] pt-4">
          {BEHAVIOUR.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="study-label whitespace-nowrap">{k}</dt>
              <dd className="study-small text-ink/70">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="mx-auto max-w-[760px] space-y-[14vh]">
        {VARIANTS.map(({ id, surface, scene, name, idea }) => (
          <section key={id}>
            <h2 className="study-lead text-ink">{id}. {name}</h2>
            <p className="study-small mb-4 mt-1 text-ink/60">{idea}</p>
            <Fit key={`${run}-${reduce}-${phone}`}>
              <Stage scene={scene} surface={surface} stacked={phone} reduce={reduce} />
            </Fit>
          </section>
        ))}
      </div>
    </div>
  );
}
