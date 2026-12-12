"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

/*
  A YEAR OF BUDGET, GONE BY APRIL (Traeco's Problem section; 2026-12-11).
  Replaces the discovery-calls fan (ResearchList), after Margaret: "maybe ...
  a visual describing how much more agentic AI is costing people than it
  used to ... try to make an impact with the visual and its design".
  The only cost figures the study has are Uber's, already cited in the
  section's text: the 2026 AI coding budget was used up by April, and
  engineers are now capped at $1,500 a month per tool. So the picture is
  that one fact drawn as a year: twelve months of budget, the first four
  filled, the other eight empty. Nothing here is estimated.

  ANIMATED AND INTERACTIVE (same day: "would be nice if the visual ... was
  interactive or at least animated"). When it scrolls into view the year
  starts as twelve budgeted months, then January to April are spent one at
  a time and the other eight empty out.
  SECOND PASS (same day): pointing at a month used to swap the caption for
  "March: budget being spent", which made the panel change height ("the
  square itself jumps up and down when the content changes") and said
  nothing ("I feel like that is useless"). A Planned / Actual switch
  replaced it for an hour and went too ("you don't need to show planned
  versus usual ... just get rid of those tabs"). Now the year plays once
  when it scrolls into view, a month only lifts under the pointer, and the
  caption keeps one fixed height.

  THE WORDMARK is the word Uber set in the site's heading face, standing in
  for the real logo: there is no Uber logo file in the project. Drop one in
  at /public/images/traeco/uber.svg and swap the <span> below for an <img>.
*/
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* the months' full names, for screen readers */
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SPENT = 4;
const STEP = 260; // ms between months being spent

export default function BudgetBurn() {
  const reduce = useReducedMotion();
  const scope = useRef<HTMLDivElement>(null);
  const inView = useInView(scope, { once: true, amount: 0.55 });
  /* how far the year has played: -1 not started, 0..4 months spent, 5 the rest emptied */
  const [at, setAt] = useState(-1);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!inView) return;
    if (reduce) { setAt(SPENT + 1); return; }
    setAt(0);
    const ids = Array.from({ length: SPENT + 1 }, (_, k) => window.setTimeout(() => setAt(k + 1), 500 + k * STEP + (k === SPENT ? 200 : 0)));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [inView, reduce]);

  const done = at > SPENT;

  return (
    <div ref={scope} className="relative rounded-[8px] bg-ink px-5 py-6 text-white md:px-10 md:py-9">
      <p className="sr-only">Uber&apos;s 2026 AI coding budget, drawn as twelve months: January to April are filled and May to December are empty, because the whole year&apos;s budget was gone by April. Engineers are now capped at $1,500 a month per tool.</p>
      <div className="flex items-center gap-3" aria-hidden>
        <span className="font-display text-[22px] leading-none tracking-[-0.04em] text-white md:text-[26px]" style={{ fontWeight: 500 }}>Uber</span>
        <span className="h-[14px] w-px bg-white/25" />
        <span className="text-[12px] text-white/55 md:text-[13px]">2026 AI coding budget</span>
      </div>
      <p className="mt-3 font-display text-[28px] leading-[1.08] tracking-[-0.03em] md:text-[44px]" aria-hidden>
        A year of budget,{" "}
        <motion.span style={{ color: "var(--study-blue)" }} initial={false} animate={{ opacity: done ? 1 : 0.25 }} /* dim until the year has played */ transition={{ duration: 0.5 }}>gone by April</motion.span>
      </p>
      <div className="mt-7 grid grid-cols-12 gap-[3px] md:mt-9 md:gap-[6px]" onPointerLeave={() => setHover(null)}>
        {MONTHS.map((m, i) => {
          const spent = i < SPENT;
          /* a spent month fills from the bottom when its turn comes; an unspent one starts as planned budget (a faint fill) and empties to a dashed outline at the end */
          const filled = spent && at > i;
          return (
            <button key={m} type="button" aria-label={spent ? `${FULL[i]}: budget spent` : `${FULL[i]}: no budget left`} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} className="group block cursor-default text-left outline-none">
              <motion.div className="relative h-[44px] overflow-hidden rounded-[3px] md:h-[76px]" initial={false} animate={{ y: hover === i ? -4 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 22 }} style={{ border: spent ? "1px solid transparent" : `1px dashed rgba(255,255,255,${done ? 0.22 : 0})`, transition: "border-color 400ms" }}>
                {/* planned budget: every month has it until the year plays out */}
                <motion.div className="absolute inset-0 rounded-[2px]" style={{ background: "var(--study-blue)" }} initial={false} animate={{ opacity: spent ? 0.22 : done ? 0 : 0.22 }} transition={{ duration: 0.45, delay: !spent && done ? (i - SPENT) * 0.05 : 0 }} />
                {spent && <motion.div className="absolute inset-0 origin-bottom rounded-[2px]" style={{ background: "var(--study-blue)" }} initial={false} animate={{ scaleY: filled ? 1 : 0 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 17 }} />}
                <span className="absolute inset-0 rounded-[2px] opacity-0 ring-1 ring-inset ring-white/70 group-focus-visible:opacity-100" />
              </motion.div>
              <p className={`mt-2 font-mono text-[9px] transition-colors duration-300 md:text-[11px] ${hover === i ? "text-white" : filled ? "text-white/80" : "text-white/30"}`}>{m}</p>
            </button>
          );
        })}
      </div>
      {/* one fixed height for both captions, so the panel never changes size */}
      <div className="relative mt-5 h-[52px] text-[12px] leading-[1.4] md:h-[38px] md:text-[13px]" aria-hidden>
        <div className="absolute inset-0 grid grid-cols-12 gap-[3px] md:gap-[6px]">
          <motion.p className="col-span-4 text-white/85" initial={false} animate={{ opacity: at >= SPENT ? 1 : 0 }} transition={{ duration: 0.4 }}>All of it spent</motion.p>
          <motion.p className="col-span-8 text-white/45" initial={false} animate={{ opacity: done ? 1 : 0 }} transition={{ duration: 0.4, delay: 0.25 }}>Nothing left for the rest of the year, and a new cap of $1,500 a month per engineer, per tool</motion.p>
        </div>
      </div>
    </div>
  );
}
