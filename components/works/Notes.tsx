"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "motion/react";
import { setCursorBubble } from "@/components/providers/CursorBubble";
import type { StudyNote } from "@/lib/works";

/*
  Notes on a study's visual (Margaret, 2026-12-10, after Shub Gaur's review:
  the micro decisions belong on the screens, not in paragraphs). Worked out
  in app/preview-lab/annotations, which is kept as the sandbox; this is the
  same behaviour made to sit on the study's real gallery rows, whose
  pictures change size with the column, so every position here is a
  percentage of the picture.

    - numbered pins fade in one by one when the visual reaches the reading line
    - a note opens while its number is hovered, as a white card (the paper
      surface she chose over ink and glass), and its words load in the way
      the site's ASCII does, every time
    - pressing a number pins its note, through scrolling too; open notes
      never overlap each other or a number, stay inside the visual unless
      dragged out, and can be dragged
    - the site's cursor pill teaches: "Hover over to see my notes" until a
      note has been opened (the "Press to pin" pill that followed it was removed 2026-12-11)
    - a small switch in the visual's corner takes its notes away
    - on a phone there is no room beside the pictures: a tap opens the note
      in one slot under them
*/

type Note = StudyNote & { n: number };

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
  /* the settled line keeps the same letter-by-letter boxes it loaded with. It used to switch to plain text at the end, which let the browser kern and wrap
     the words afresh, so the card changed size as its text finished loading (Margaret, 2026-12-11: "I don't want to see the square shift and get bigger,
     even though the note itself is not changing"). */
  if (p >= 1) return <><span className="sr-only">{text}</span><span aria-hidden>{Array.from(text).map((ch, i) => (ch === " " ? " " : <span key={i}>{ch}</span>))}</span></>;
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

type Vec = { x: number; y: number };
const ZERO: Vec = { x: 0, y: 0 };

/* one note: the number on its picture and, while it is hovered or pinned, its card.
   Inside a phone mockup the screen is 3.29% of the frame's width in from every side, which is 1.57% of its height. */
function Annotated({ note, surface, frame, wide, right, stacked, reduce, shown, open, pinned, teach, bind, bounds, off, setOff, push, register }: { note: Note; surface: Surface; frame: boolean; wide: boolean; right: boolean; stacked: boolean; reduce: boolean; shown: boolean; open: boolean; pinned: boolean; teach: boolean; bind: Bound; bounds: RefObject<HTMLDivElement | null>; off: Vec; setOff: (v: Vec, dragging: boolean) => void; push: Vec; register: (el: HTMLDivElement | null) => void }) {
  const [outGap, setOutGap] = useState({ gap: 0, left: false });
  const p = useLoad(open, reduce);
  const card = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const last = useRef<Vec>(off);
  const grab = useRef<{ cx: number; cy: number; ox: number; oy: number; minX: number; maxX: number; minY: number; maxY: number } | null>(null);
  const px = frame ? 3.29 + note.at[0] * 0.9342 : note.at[0], py = frame ? 1.568 + note.at[1] * 0.96864 : note.at[1];
  const top = note.at[1] < 55;
  const drag: Drag = {
    onPointerDown: (e) => {
      const c = card.current, b = bounds.current;
      if (!c || !b) return;
      const r = c.getBoundingClientRect(), s = b.getBoundingClientRect();
      /* it may go a card's width past the sides and a little past the top and bottom, so it is never lost, and where it starts is always allowed */
      const OUT_X = 170, OUT_Y = 60;
      grab.current = { cx: e.clientX, cy: e.clientY, ox: off.x + push.x, oy: off.y + push.y, minX: Math.min(0, s.left - OUT_X - r.left), maxX: Math.max(0, s.right + OUT_X - r.right), minY: Math.min(0, s.top - OUT_Y - r.top), maxY: Math.max(0, s.bottom + OUT_Y - r.bottom) };
      setDragging(true);
      last.current = { x: off.x + push.x, y: off.y + push.y }; // where it has been pushed to becomes where it is
      setOff(last.current, true);
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
    },
    onPointerMove: (e) => {
      const g = grab.current;
      if (!g) return;
      const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
      last.current = { x: g.ox + within(e.clientX - g.cx, g.minX, g.maxX), y: g.oy + within(e.clientY - g.cy, g.minY, g.maxY) };
      setOff(last.current, true);
    },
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
        /* the "Press to pin" cursor pill is gone (Margaret, 2026-12-11) */
        tabIndex={shown ? 0 : -1}
        {...bind}
        className="group absolute z-20 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none"
        /* a 38px hit area around the 18px number, so the note opens before the mouse is exactly on it */
        style={{ left: `${px}%`, top: `${py}%`, width: 38, height: 38, opacity: shown ? 1 : 0, pointerEvents: shown ? "auto" : "none", transition: reduce ? "none" : "opacity 500ms" }}
      >
        <span className="grid place-items-center rounded-full group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-white" style={{ width: 18, height: 18, background: open ? "var(--study-blue)" : "#fff", color: open ? "#fff" : "var(--study-blue)", /* pinned: a second ring around the filled number, like a pin's head */
          boxShadow: pinned ? "0 0 0 1.5px var(--study-blue), 0 0 0 3.5px #fff, 0 0 0 5px var(--study-blue), 0 2px 6px rgba(0,0,0,0.3)" : "0 0 0 1.5px var(--study-blue), 0 2px 6px rgba(0,0,0,0.3)", fontFamily: MONO.fontFamily, fontSize: 9, lineHeight: 1, transition: reduce ? "none" : "background-color 200ms, color 200ms, box-shadow 200ms" }}>
          {note.n}
        </span>
      </button>
      {open && shown && !stacked && (
        <PopUp anchor={(el) => { card.current = el; register(el);
          /* a note that opens outside its picture also clears the whole figure (the stage or backdrop behind the picture), so it never sits on the graphic (Margaret, 2026-12-10) */
          if (el && (note.side === "out" || note.key)) { const pic = el.offsetParent as HTMLElement | null, fig = el.closest("figure"); if (pic && fig) { const P = pic.getBoundingClientRect(), F = fig.getBoundingClientRect();
            /* it opens in whichever margin its number is nearer to (Margaret, 2026-12-10: a note on the left can pop up and stay on the left) */
            /* ...but only when the card fits between the scrollbar's section names and the figure; otherwise it takes the right margin, so it never sits on the names (Margaret, 2026-12-11). Either margin is outside the whole figure, so it is clear of the visual too. */
            const railRight = Math.max(0, ...Array.from(document.querySelectorAll<HTMLElement>("[data-study-rail] button")).map((b) => (b.textContent?.trim() && getComputedStyle(b).opacity !== "0" ? b.getBoundingClientRect().right : 0)));
            const x = P.left + (P.width * px) / 100, left = x - F.left < F.right - x && F.left - 12 - 150 >= railRight + 16, g = Math.max(0, left ? P.left - F.left : F.right - P.right);
            setOutGap((v) => (Math.abs(v.gap - g) > 1 || v.left !== left ? { gap: g, left } : v)); } } }} note={note} surface={surface} p={p} dim={false} pinned={pinned} onUnpin={bind.onClick} bind={{ onPointerEnter: bind.onPointerEnter, onPointerLeave: bind.onPointerLeave }} drag={drag} style={{ position: "absolute", zIndex: dragging ? 32 : 30, width: 150, /* a phone or a cut-out: the card stands outside its picture. A WIDE picture (a dashboard, a chart) fills the column, so the card opens inside it, beside its number. */
          ...(note.side === "out" || note.key ? (typeof window !== "undefined" && window.innerWidth >= 1360 ? { ...(outGap.left ? { right: `calc(100% + ${outGap.gap + 12}px)` } : { left: `calc(100% + ${outGap.gap + 12}px)` }), top: `calc(${py}% - 18px)` } : { left: `clamp(0px, calc(${px}% - 12px), calc(100% - 150px))`, top: "calc(100% + 10px)" }) : { ...(wide ? (right ? { left: `calc(${px}% + 22px)` } : { right: `calc(${100 - px}% + 22px)` }) : right ? { left: "calc(100% + 10px)" } : { right: "calc(100% + 10px)" }), ...(top ? { top: `calc(${py}% - 18px)` } : { bottom: `calc(${100 - py}% - 18px)` }) }), transform: `translate(${off.x + push.x}px, ${off.y + push.y}px)`, /* while its words are still loading a card is placed, not slid: the push that clears a neighbouring card used to animate 380ms as the card appeared, so the square drifted up or down while the text loaded (Margaret, 2026-12-11) */ transition: `opacity 200ms${dragging || reduce || p < 1 ? "" : ", transform 380ms cubic-bezier(0.22, 1, 0.36, 1)"}` }} />
      )}
    </>
  );
}

/* the phone layout's open note, in the slot under the pictures */
function SlotNote({ note, surface, reduce }: { note: Note; surface: Surface; reduce: boolean }) {
  const p = useLoad(true, reduce);
  return <PopUp note={note} surface={surface} p={p} dim={false} />;
}

/* The stage a study's pictures stand on, with their notes. It draws the
   stage box (className), the corner switch and the phone slot, and hands
   its children `layer(i, opts)`: call it inside picture i's own box, which
   must be `relative`, to put that picture's numbers and cards there.
   frame: the picture is inside the phone mockup. count: how many pictures
   the row holds, which decides the side a card opens on (outward for the
   first and last, the pin's nearer side for one in the middle). */
export default function NoteStage({ notes: given, className = "", children, stacked: forceStacked, reduce: forceReduce }: { notes: StudyNote[]; className?: string; children: (layer: (item: number, opts: { frame: boolean; count: number; wide?: boolean }) => ReactNode) => ReactNode; stacked?: boolean; reduce?: boolean }) {
  const surface: Surface = "paper";
  const notes: Note[] = given.map((n, i) => ({ ...n, n: i + 1 }));
  const system = useReducedMotion();
  const reduce = forceReduce ?? !!system;
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const f = () => setNarrow(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  const stacked = forceStacked ?? narrow;
  const stage = useRef<HTMLDivElement>(null);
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
  const [offs, setOffs] = useState<Record<number, Vec>>({});
  const [pushes, setPushes] = useState<Record<number, Vec>>({});
  const [dragged, setDragged] = useState<number | null>(null);
  const cards = useRef(new Map<number, HTMLDivElement>());
  const leave = useRef(0);

  useEffect(() => {
    const place = () => {
      const el = stage.current, m = mouse.current;
      if (!el || !m) return setHintOn(false);
      const r = el.getBoundingClientRect(), mid = window.innerHeight / 2;
      const near = m.x >= r.left - 80 && m.x <= r.right + 80 && m.y >= r.top - 80 && m.y <= r.bottom + 80;
      const passing = performance.now() - scrolled.current < 1200 && r.top < mid && r.bottom > mid;
      setHintOn(near || passing);
    };
    /* the numbers start once the picture is properly in view (its top in the upper 40% of the window, or all of it on screen). It was 62%, which started them
       while most of the picture was still below the fold, so they had all appeared before anyone could watch them (Margaret, 2026-12-10). */
    const reached = () => { const el = stage.current; if (!el) return; const r = el.getBoundingClientRect(); if (r.top <= window.innerHeight * 0.4 || r.bottom <= window.innerHeight) setStarted(true); };
    const onScroll = () => { reached(); scrolled.current = performance.now(); place(); window.setTimeout(place, 1250); };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; mouse.current = { x: e.clientX, y: e.clientY }; place(); };
    reached();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); window.removeEventListener("pointermove", onMove); };
  }, []);

  /* KEY notes open themselves once the numbers are all out, and stay open beside the picture until pressed (Margaret, 2026-12-10: "have them be automatically
     pressed on when you scroll past ... just stays on the screen to the side"). They were printed under the picture for a day; that is gone. */
  const keyed = useRef(false);
  useEffect(() => {
    if (keyed.current || !started || shown < notes.length) return;
    keyed.current = true;
    const keys = notes.filter((n) => n.key).map((n) => n.n);
    /* only where there is a margin to open into: on a narrower window a pinned card falls under its picture and covered the text there, so key notes stay as ordinary hover notes (2026-12-11) */
    if (keys.length && window.innerWidth >= 1360) setHeld((h) => (h.length ? h : keys));
  }, [started, shown, notes]);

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
    /* a beat before closing, so the mouse can cross to the card; each number only ever closes its own note */
    onPointerLeave: () => { window.clearTimeout(leave.current); leave.current = window.setTimeout(() => setHover((v) => (v === n ? null : v)), 220); },
    onClick: () => { setHeld((v) => (v.includes(n) ? v.filter((m) => m !== n) : [...v, n])); setSeen(true); learn("pin"); },
    onFocus: () => { setHover(n); setSeen(true); },
    onBlur: () => setHover((v) => (v === n ? null : v)),
  });

  /* no two open notes overlap, and none rests on a number: every open card
     is laid out from where it wants to be and any pair closer than 8px is
     moved apart along the shorter way out. The dragged card holds still;
     where the mouse is never changes the layout (that made cards bounce).
     Sizes come from offsetWidth and offsetTop, which a transition in
     flight does not bend. */
  const openKey = on ? notes.filter((n) => isOpen(n.n)).map((n) => n.n).join(",") : "";
  useLayoutEffect(() => {
    const st = stage.current;
    const ids = openKey ? openKey.split(",").map(Number) : [];
    /* an element's place inside the stage, walking up through whatever positioned boxes lie between */
    const at = (el: HTMLElement) => { let x = 0, y = 0, e: HTMLElement | null = el; while (e && e !== st) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; } return { x, y }; };
    const boxes = ids.flatMap((n) => {
      const el = cards.current.get(n);
      if (!el) return [];
      const o = offs[n] ?? ZERO, q = at(el);
      const box = { n, x: q.x + o.x, y: q.y + o.y, w: el.offsetWidth, h: el.offsetHeight, px: 0, py: 0, fixed: n === dragged };
      /* a card that would hang over the stage's edge (three or four phones leave no wall beside the outer ones) opens on
         its picture's INNER side instead, over the neighbouring picture: outside the stage it landed on the study's side
         rail (Margaret, 2026-12-10). Only where it has not been dragged; a dragged card stays where it was put. */
      const it = el.offsetParent as HTMLElement | null;
      if (st && it && it !== st && !offs[n] && it.dataset.noteWide === undefined) {
        const ix = at(it).x;
        /* judged against the PAGE, not the stage: a card may hang over the stage's edge wherever the page has room for
           it. It only turns inward when it would cover the study's side rail or leave the window. (Turning inward
           at the stage's edge put right-hand notes in the middle, over the pictures; Margaret, 2026-12-10.) */
        const sl = st.getBoundingClientRect().left;
        /* the rail's own box is narrower than its labels, so its right edge is the furthest edge of anything in it */
        const railEl = document.querySelector<HTMLElement>("[data-study-rail]");
        let railRight = 0;
        if (railEl && getComputedStyle(railEl).display !== "none") for (const e of railEl.querySelectorAll("*")) railRight = Math.max(railRight, e.getBoundingClientRect().right);
        const leftLimit = railRight > 0 ? railRight + 12 : 8, rightLimit = document.documentElement.clientWidth - 8;
        if (sl + box.x < leftLimit) box.px = ix + it.offsetWidth + 10 - box.x;
        else if (sl + box.x + box.w > rightLimit) box.px = ix - 10 - box.w - box.x;
      }
      return [box];
    });
    if (boxes.length) st?.querySelectorAll<HTMLElement>("[data-pin]").forEach((el) => {
      const q = at(el);
      boxes.push({ n: -1, x: q.x - 13, y: q.y - 13, w: 26, h: 26, px: 0, py: 0, fixed: true });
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

  const layer = (item: number, { frame, count: n, wide = false }: { frame: boolean; count: number; wide?: boolean }) => notes.map((note, j) => note.item === item && (
    <Annotated key={note.n} note={note} surface={surface} frame={frame} wide={wide} right={wide ? note.at[0] < 58 : item === 0 && n > 1 ? false : item === n - 1 && n > 1 ? true : note.at[0] >= 50} stacked={stacked} reduce={reduce} shown={on && j < shown} open={isOpen(note.n)} pinned={on && held.includes(note.n)} teach={!know.pin} bind={bind(note.n)} bounds={stage} off={offs[note.n] ?? ZERO} setOff={(v, d) => { setOffs((o) => ({ ...o, [note.n]: v })); setDragged(d ? note.n : null); }} push={pushes[note.n] ?? ZERO} register={(el) => { if (el) cards.current.set(note.n, el); else cards.current.delete(note.n); }} />
  ));

  return (
    <div ref={stage} className={`relative ${className}`}>
      {/* the notes switch: a 22px note icon on a rounded square that answers the stage's corner, struck through when the notes are off */}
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
          <path d="M2 1.5h8v5.5L7 10.5H2z" />
          <path d="M10 7H7v3.5" />
          <path d="M4 4h4M4 6h2" />
          {!on && <path d="M1 11L11 1" strokeWidth="1.3" />}
        </svg>
      </button>
      {children(layer)}
      {/* on a phone a tapped note opens in one slot under the pictures, and the hint, reworded for a tap, waits there until then */}
      {stacked && (
        <div className="mx-auto max-w-[320px] pt-4" style={{ minHeight: 120 }}>
          {openNote ? <SlotNote key={openNote.n} note={openNote} surface={surface} reduce={reduce} /> : (
            <p className="mx-auto w-max rounded-full border border-black/[0.06] bg-white px-[14px] py-[7px] text-[13px] leading-none text-ink shadow-[0_6px_22px_rgba(0,0,0,0.14)]" style={{ opacity: wantHint ? 1 : 0, transition: reduce ? "none" : "opacity 300ms" }}>{HINT.replace("Hover over", "Tap")}</p>
          )}
        </div>
      )}
    </div>
  );
}
