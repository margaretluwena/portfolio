"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { Detail, Block, Media, Visual, Work } from "@/lib/works";
import StudyVideo from "@/components/works/StudyVideo";
import NoteStage from "@/components/works/Notes";
import IntegrationSnippet from "@/components/works/motion/IntegrationSnippet";
import BeforeAfterSlider from "@/components/works/motion/BeforeAfterSlider";
import ResearchFunnel from "@/components/works/motion/ResearchFunnel";
import BudgetBurn from "@/components/works/motion/BudgetBurn";
import ResearchList from "@/components/works/motion/ResearchList";
import ReportVsLive from "@/components/works/motion/ReportVsLive";
import PhoneFlip from "@/components/works/motion/PhoneFlip";
import PhoneFrame from "@/components/works/PhoneFrame";
import { indexWorks } from "@/lib/works";
import Prox from "@/components/ui/Prox";
import { TransitionLink } from "@/components/providers/PageTransition";
import imageSizes from "@/lib/image-sizes.json";

/*
  Case-study spine v2 renderers. One component per block type, dispatched
  by <Blocks/>; adding a work is a data edit only (lib/works.ts).

  Template (2026-10-08): every rail section opens with its name as a blue
  .study-label and sets its prose in .study-body (see globals.css). The
  rail sits in the left gutter with "Return" above the section links.

  Reduced motion: nothing here animates (blocks render static; the rail
  jump falls back from smooth to instant scrolling). Embeds never
  autoplay; video uses native keyboard-operable controls.
*/

/* rail: derived from blocks, context/problem/solution/gate only -
   wip and artifactGrid render inline but never appear in the rail */
const RAIL_TYPES = ["context", "brief", "problem", "solution", "also", "lessons", "essay"] as const;
const RAIL_NAMES: Record<string, string> = {
  context: "Context",
  brief: "Brief",
  problem: "Problem",
  solution: "Solution",
  also: "Around it", // the work around the product story (was "Also", then "Alongside", 2026-10-26)
  lessons: "Takeaways",
};

export function visibleBlocks(work: Work): Block[] {
  return work.blocks;
}

export function railEntries(work: Work): { id: string; name: string; child?: boolean; parent?: boolean }[] {
  return visibleBlocks(work)
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => (RAIL_TYPES as readonly string[]).includes(b.type) && !(b.type === "essay" && b.rail === null))
    .flatMap(({ b, i }) => {
      const id = `block-${i}-${b.type}`;
      if (b.type !== "essay") return [{ id, name: RAIL_NAMES[b.type] }];
      const own = { id, name: b.rail ?? b.title, child: b.railChild };
      return b.railGroup ? [{ id, name: b.railGroup, parent: true }, own] : [own];
    });
}

/* ---------- NEED placeholders ----------
   Text fields whose value is exactly "NEED" are unwritten content
   (authoring guidance in docs/content/*.md never ships). They render as
   gray blocks in the same language as NEED media. */

export const isNeed = (s?: string) => s === "NEED";

/* Ship floor for the application weekend (Margaret, 2026-08-01): nothing
   gray ships - NEED text, NEED media, and NEED credit rows render as
   nothing instead of placeholders. Flip to false to see the authoring
   placeholders again. Real assets still replace hidden slots on top. */
export const HIDE_NEEDS = true;

export function NeedText({ label, lines = 1, className = "" }: { label: string; lines?: number; className?: string }) {
  if (HIDE_NEEDS) return null;
  return (
    <span
      className={`grid w-full place-items-center bg-placeholder/50 ${className}`}
      style={{ minHeight: `${lines * 2.5}rem` }}
    >
      <span className="px-4 py-2 text-center text-label uppercase text-ink/40">NEED · {label}</span>
    </span>
  );
}

/* ---------- media ----------
   Every image renders at its REAL aspect (lib/image-sizes.json, built by
   `npm run images`) and never wider than its pixels allow on a 2x screen -
   the 2026-10-08 audit found phone screenshots squashed into a 3:2 box and
   small stand-ins stretched 5x. Portrait images (app screens) sit at under
   half the column, centered; landscape ones take the column. */

const SIZES = imageSizes as unknown as Record<string, [number, number]>;

function MediaView({ media, sizes = "(max-width: 768px) 92vw, 70vw" }: { media: Media; sizes?: string }) {
  if (media.embed) {
    return (
      <div className="aspect-video w-full overflow-hidden bg-placeholder/40">
        <iframe
          src={media.embed}
          title={media.alt}
          className="h-full w-full"
          allow="encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (media.src === "NEED") {
    if (HIDE_NEEDS) return null;
    return (
      <div className="grid aspect-[3/2] w-full place-items-center bg-placeholder/50">
        <span className="px-4 text-center text-label uppercase text-ink/40">NEED · {media.alt}</span>
      </div>
    );
  }
  if (media.video) {
    /* native controls; metadata only until played; inline on phones */
    return (
      <video
        src={media.src}
        poster={media.poster}
        controls
        preload="metadata"
        playsInline
        className="w-full rounded-[4px] bg-placeholder/40"
      />
    );
  }
  const [w, h] = SIZES[media.src] ?? [1280, 853];
  const portrait = isPortrait(media);
  /* portrait images (phone screens, tall packaging shots) are capped at 58vh
     and scale by height, so a 644x1400 screen never towers over its caption
     (Margaret, 2026-10-20: "really long and awkwardly placed") */
  return (
    <Image
      src={media.src}
      alt={media.alt}
      width={w}
      height={h}
      sizes={portrait ? "(max-width: 768px) 60vw, 25vw" : sizes}
      className={`block rounded-[4px] ${portrait ? "" : ""}`}
      /* landscape images take the column's full width (capped at their own
         pixel width) and share the text's left edge - centred, narrower
         images read as misaligned next to left-set copy (Margaret, 2026-10-21) */
      style={
        portrait
          ? { width: "auto", height: "auto", maxHeight: "58vh", maxWidth: `min(100%, ${Math.round(w / 2)}px)` }
          : { width: "100%", height: "auto", maxWidth: `min(100%, ${w}px)` }
      }
    />
  );
}

const isPortrait = (media: Media) => {
  if (media.src === "NEED" || media.video || media.embed) return false;
  const [w, h] = SIZES[media.src] ?? [1280, 853];
  return h > w * 1.15;
};

/* ---------- blocks ---------- */

/* Only phone screens and cut-outs sit on the wall (.study-stage). Web-format visuals (dashboards, sites, recordings of
   them) stand on their own, edge to edge: the wall was tried for them on 2026-12-10 and taken back the same day
   (Margaret: "you don't need that for the others, it's web format"). */
function SectionLabel({ children }: { children: React.ReactNode }) {
  /* a section's heading is a sentence that tells the story, set large in ink
     (feedback, 2026-11-04: someone should get the project from the titles) */
  return <h2 className="study-heading">{children}</h2>;
}

function ContextBlock({ block }: { block: Extract<Block, { type: "context" }> }) {
  return (
    <section className="space-y-5">
      <SectionLabel>{RAIL_NAMES.context}</SectionLabel>
      <p className="study-body whitespace-pre-line text-ink">{block.body}</p>
      {block.media && <MediaView media={block.media} />}
    </section>
  );
}

function ProblemBlock({ block }: { block: Extract<Block, { type: "problem" }> }) {
  return (
    <section className="space-y-6">
      <SectionLabel>{RAIL_NAMES.problem}</SectionLabel>
      {isNeed(block.headline) ? (
        <NeedText label="problem headline" className="max-w-[440px]" />
      ) : (
        <h3 className="study-body font-medium text-ink">{block.headline}</h3>
      )}
      {/* evidence reads as data, not prose: label treatment, hairline-topped row */}
      <ul className="grid gap-6 md:grid-cols-3">
        {block.evidence.map((fact) => (
          <li key={fact} className="border-t border-hairline pt-3 text-label uppercase leading-relaxed text-ink/60">
            {fact}
          </li>
        ))}
      </ul>
      {isNeed(block.body) ? (
        <NeedText label="problem body" lines={3} />
      ) : (
        <p className="study-body whitespace-pre-line text-ink">{block.body}</p>
      )}
      {block.media && <MediaView media={block.media} />}
    </section>
  );
}

function SolutionBlock({ block }: { block: Extract<Block, { type: "solution" }> }) {
  /* under the ship floor, a piece that is all NEED leaves no empty shell */
  const pieces = HIDE_NEEDS
    ? block.pieces.filter((p) => !(isNeed(p.name) && isNeed(p.caption) && p.media.src === "NEED"))
    : block.pieces;
  return (
    <section className="space-y-[9vh]">
      <SectionLabel>{RAIL_NAMES.solution}</SectionLabel>
      {pieces.map((piece, i) => {
        const tall = isPortrait(piece.media);
        const text = (
          <div className="space-y-4">
            {isNeed(piece.name) ? (
              <NeedText label="piece name" className="max-w-[220px]" />
            ) : (
              <h3 className="study-body font-medium text-ink">{piece.name}</h3>
            )}
            {isNeed(piece.caption) ? (
              <NeedText label="caption" lines={2} className="max-w-[62ch]" />
            ) : (
              <p className="study-body max-w-[48ch] text-ink/70">{piece.caption}</p>
            )}
          </div>
        );
        /* a tall image sits beside its text instead of under it, so the
           column never carries a phone screen with nothing to its sides
           (Margaret, 2026-10-20) */
        /* a gallery: the piece's extra images in one row, side by side, tops
           aligned, with a clear breath above it (Margaret, 2026-10-21) */
        const gallery = piece.gallery && piece.gallery.length > 0 && (
          <div className="grid grid-flow-col auto-cols-fr items-start gap-3 pt-[4vh] md:gap-5">
            {piece.gallery.map((m) => {
              const [w, h] = SIZES[m.src] ?? [1200, 1600];
              /* phone screens in a two-up gallery would run the full half
                 column and tower; tall images scale by height instead,
                 like MediaView's portrait cap (2026-10-26) */
              const tall = h > w * 1.15;
              return (
                <Image
                  key={m.src}
                  src={m.src}
                  alt={m.alt}
                  width={w}
                  height={h}
                  sizes="(max-width: 768px) 30vw, 18vw"
                  className="block rounded-[4px]"
                  style={tall ? { width: "auto", height: "auto", maxHeight: "44vh", maxWidth: "100%" } : { width: "100%", height: "auto" }}
                />
              );
            })}
          </div>
        );
        /* a tall image beside its text sits flush with the column's right edge,
           so the phone screens down the study share one line (Margaret, 2026-10-21) */
        return tall ? (
          <div key={`${i}-${piece.name}`} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,42%)] md:items-start md:gap-10">
              {text}
              <div className="md:flex md:justify-end">
                <MediaView media={piece.media} />
              </div>
            </div>
            {gallery}
          </div>
        ) : (
          <div key={`${i}-${piece.name}`} className="space-y-5">
            {text}
            <MediaView media={piece.media} />
            {gallery}
          </div>
        );
      })}
    </section>
  );
}

function BriefBlock({ block }: { block: Extract<Block, { type: "brief" }> }) {
  return (
    <section className="space-y-6">
      <SectionLabel>{RAIL_NAMES.brief}</SectionLabel>
      <h3 className="study-body font-medium text-ink">{block.objective}</h3>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <h4 className="text-label uppercase text-ink/50">Goals</h4>
          <ul className="mt-3 space-y-2">
            {block.goals.map((g) => (
              <li key={g} className="study-body border-t border-hairline pt-2 text-ink">{g}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-label uppercase text-ink/50">What I did</h4>
          <ul className="mt-3 space-y-2">
            {block.did.map((d) => (
              <li key={d} className="study-body border-t border-hairline pt-2 text-ink">{d}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function LessonsBlock({ block }: { block: Extract<Block, { type: "lessons" }> }) {
  return (
    <section className="space-y-6">
      <SectionLabel>{RAIL_NAMES.lessons}</SectionLabel>
      <ol className="grid gap-8 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-10">
        {block.items.map((it, i) => (
          <li key={it.title} className="space-y-2 border-t border-hairline pt-4">
            <span className="text-label uppercase text-ink/40">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="study-body font-medium text-ink">{it.title}</h3>
            <p className="study-body text-ink/70">{it.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- placeholders in the copy ----------
   Margaret's [MAR: ...] and [CHECK ...] notes stay in the text and render as
   highlighted slots so she can see on the page what is still hers to fill
   (2026-10-29). Nothing else about the sentence changes. */
const SLOT_RE = /(\[(?:MAR|CHECK)[^\]]*\]|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
const LINK_RE = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/;
/* also renders [label](https://...) as a link, for sourcing a figure in the copy */
export function Marked({ text }: { text: string }) {
  const parts = text.split(SLOT_RE);
  return (
    <>
      {parts.map((part, i) => {
        const link = part.match(LINK_RE);
        if (link) {
          return (
            <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className="text-link">{link[1]}</a>
          );
        }
        return part.startsWith("[MAR") || part.startsWith("[CHECK") ? (
          <mark key={i} className="rounded-[3px] bg-[#fff2a8] px-1 text-ink/80">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </>
  );
}

/* a section's visual: recorded footage, a coded animation, an image, or a
   slot still to be filled; each with one caption line under it */
function VisualView({ visual }: { visual: Visual }) {
  const reduceMotion = useReducedMotion();
  if (visual.kind === "slot") {
    return (
      <div className="grid aspect-[16/9] w-full place-items-center rounded-[4px] bg-placeholder/40 px-6 text-center">
        <span className="text-label uppercase text-ink/50"><Marked text={visual.note} /></span>
      </div>
    );
  }
  /* captions carry [MAR] notes too (a recording to replace a still), so they go through Marked (2026-11-02) */
  const caption = "caption" in visual && visual.caption ? <p className="study-small text-ink/50"><Marked text={visual.caption} /></p> : null;
  if (visual.kind === "video") {
    return (
      <figure className="space-y-3">
        {/* recordings stand on their own again; the wall behind them was tried and taken back the same day (Margaret, 2026-11-14: "dont do the backgrounds as of yet"). Only phone mockups and cut-outs sit on the stage. */}
        <div className="study-shot study-shot-box"><StudyVideo src={visual.src} poster={visual.poster} aspect={visual.aspect ?? "1128 / 623"} label={visual.caption || "Recorded product footage"} /></div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }
  if (visual.kind === "animation") {
    const Comp = visual.name === "mark-phone" ? PhoneFlip : visual.name === "integration-snippet" ? IntegrationSnippet : visual.name === "before-after" ? BeforeAfterSlider : visual.name === "report-vs-live" ? ReportVsLive : visual.name === "research-list" ? ResearchList : visual.name === "budget-burn" ? BudgetBurn : ResearchFunnel;
    return (
      <figure className="space-y-3">
        {visual.name === "before-after" ? <div className="study-shot study-shot-box"><Comp /></div> : visual.name === "integration-snippet" ? <div className="study-shot study-shot-split"><Comp /></div> : <Comp />}
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }
  if (visual.kind === "gallery") {
    /* a row of images, tops aligned, like a solution piece's gallery; phone
       screens scale by height so five of them fit the column (2026-11-02).
       With `groups`, the row splits into labelled runs, a muted run dimmed
       and desaturated, so what did not ship reads apart from what did
       (Margaret, 2026-11-02: "make it more obvious that these three didn't
       work and the two did"). */
    /* a muted run turns grey as it scrolls into view, one image after the
       next, and stays grey (Margaret, 2026-11-02: "animate it turning grey
       when you scroll"); reduced motion renders it grey from the start */
    /* a row of nothing but phone screens packs them side by side from the left at a readable height, instead of one small screen per equal column with empty space between (2026-11-14: bigger visuals) */
    const cutout = !!visual.cutout;
    const allTall = (media: Media[]) => media.every((m) => { const [w, h] = SIZES[m.src] ?? [1200, 1600]; return h > w * 1.15; });
    /* a row of tall screens: every image keeps its own shape and all of them come out the SAME height. Each item's share of the row is its width-to-height ratio, so they scale together when the column narrows; a fixed pixel height here squashed them sideways on a narrow window (found 2026-11-14). The row is capped so that height tops out at TALL_H. */
    const TALL_H = cutout ? 300 : 400, TALL_GAP = 40;
    /* a screenshot goes in the phone mockup, so its share of the row is the mockup's shape; a cut-out keeps its own */
    const ratio = (m: Media) => { if (!cutout) return 430 / 902; const [w, h] = SIZES[m.src] ?? [1200, 1600]; return w / h; };
    const rowMax = (media: Media[]) => TALL_H * media.reduce((n, m) => n + ratio(m), 0) + TALL_GAP * (media.length - 1);
    const row = (media: Media[], muted?: boolean, grouped?: boolean, bare?: boolean) => {
      const stage = allTall(media);
      /* layer: a staged row with notes hands each picture its numbers and cards (Notes.tsx) */
      const items = (layer?: (i: number) => React.ReactNode) => (
        <>
        {media.map((m, i) => {
          const [w, h] = SIZES[m.src] ?? [1200, 1600];
          const tall = h > w * 1.15;
          const img = (
            <Image
              src={m.src}
              alt={m.alt}
              width={w}
              height={h}
              sizes="(max-width: 768px) 45vw, 20vw"
              className={`block ${tall && stage ? (cutout ? "h-auto w-full" : "absolute inset-0 h-full w-full object-cover object-top") : "rounded-[4px]"}`}
              style={tall ? (stage ? undefined : { width: "auto", height: "auto", maxHeight: "44vh", maxWidth: "100%" }) : { width: "100%", height: "auto" }}
            />
          );
          return muted ? (
            <motion.div
              key={m.src}
              initial={reduceMotion ? { filter: "grayscale(1)", opacity: 0.45 } : { filter: "grayscale(0)", opacity: 1 }}
              whileInView={{ filter: "grayscale(1)", opacity: 0.45 }}
              /* hovering a greyed image brings its colour back while the pointer is on it (Margaret, 2026-11-02) */
              whileHover={{ filter: "grayscale(0)", opacity: 1, transition: { duration: 0.35, delay: 0 } }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : 0.5 + i * 0.25, ease: [0.22, 1, 0.36, 1] }}
              /* a greyed phone screen takes the same share of the row and the same mockup as one that is not greyed (it had neither, so a greyed run of phone screens drew an empty stage; found 2026-12-10) */
              className={stage ? "relative w-full" : undefined}
              style={stage ? { flex: `${Math.round(ratio(m) * 1000)} 1 0%` } : undefined}
            >
              {stage && !cutout ? <PhoneFrame className="w-full">{img}</PhoneFrame> : img}
            </motion.div>
          ) : (
            <div key={m.src} data-note-wide={!stage && layer ? "" : undefined} className={stage ? "relative w-full" : layer ? "relative" : undefined} style={stage ? { flex: `${Math.round(ratio(m) * 1000)} 1 0%` } /* x1000: grow factors that sum to less than 1 only hand out part of the row, which left a lone screen at under half its size */ : undefined}>{stage && !cutout ? <PhoneFrame className="w-full">{img}</PhoneFrame> : img}{layer?.(i)}</div>
          );
        })}
        </>
      );
      /* bare: only the phones, for a caller that draws one stage behind several runs */
      if (stage && bare) return <div className={`flex gap-3 md:gap-8 ${cutout ? "items-end" : "items-start"}`}>{items()}</div>;
      return stage ? (
        /* phone screens are tall and narrow: set from the left they left most of the column empty beside them (Margaret, 2026-11-14). They sit centred on a stage as wide as the column, in the same paper tone as the phone animation, with room around them. */
        visual.notes?.length && !muted && !grouped ? (
          <NoteStage notes={visual.notes} className="study-stage rounded-[6px] px-4 py-8 md:px-8 md:py-16">
            {(layer) => (
              <div className={`mx-auto grid grid-cols-2 gap-3 md:flex md:gap-10 ${cutout ? "items-end" : "items-start"}`} style={{ maxWidth: rowMax(media) }}>
                {items((i) => layer(i, { frame: !cutout, count: media.length }))}
              </div>
            )}
          </NoteStage>
        ) : (
        <div className="study-stage rounded-[6px] px-4 py-8 md:px-8 md:py-16">
          <div className={`mx-auto grid grid-cols-2 gap-3 md:flex md:gap-10 ${cutout ? "items-end" : "items-start"}`} style={{ maxWidth: rowMax(media) }}>
            {items()}
          </div>
        </div>
        )
      ) : (
        /* wide screenshots side by side: with notes, each picture carries its numbers and the cards open inside it */
        visual.notes?.length && !muted && !grouped ? (
          <NoteStage notes={visual.notes}>
            {(layer) => <div className="study-shot grid grid-flow-col auto-cols-fr items-start gap-3 md:gap-4">{items((i) => layer(i, { frame: false, count: media.length, wide: true }))}</div>}
          </NoteStage>
        ) : (
        <div className="grid grid-flow-col auto-cols-fr items-start gap-3 md:gap-4">{items()}</div>
        )
      );
    };
    return (
      <figure className="space-y-3">
        {visual.groups && visual.groups.every((g) => allTall(g.media)) ? (
          /* runs of phone screens share ONE stage, each run under its label with a hairline between runs. Each run used to get its own stage, so a run of two and a
             run of one drew two backgrounds of different sizes (Margaret, 2026-12-10). */
          <div className="study-stage rounded-[6px] px-4 py-8 md:px-10 md:py-12">
            <div className="mx-auto flex items-stretch" style={{ maxWidth: rowMax(visual.groups.flatMap((g) => g.media)) + 80 * (visual.groups.length - 1) }}>
              {visual.groups.map((g, gi) => (
                <div key={g.label || gi} className={`min-w-0 space-y-4 ${gi ? "ml-4 border-l border-ink/15 pl-4 md:ml-10 md:pl-10" : ""}`} style={{ flex: `${Math.round(g.media.reduce((n, m) => n + ratio(m), 0) * 1000)} 1 0%` }}>
                  {g.label && <div className={`text-label uppercase ${g.muted ? "text-ink/45" : "text-[var(--study-blue)]"}`}>{g.label}</div>}
                  {row(g.media, g.muted, true, true)}
                  {g.reason && <p className={`study-small ${g.muted ? "text-ink/55" : "text-ink"}`}>{g.reason}</p>}
                </div>
              ))}
            </div>
          </div>
        ) : visual.groups ? (
          <div className="grid gap-6 md:gap-8" style={{ gridTemplateColumns: visual.groups.map((g) => `${g.media.length}fr`).join(" ") }}>
            {visual.groups.map((g, gi) => (
              <div key={g.label || gi} className="space-y-3">
                {g.label && <div className={`text-label uppercase ${g.muted ? "text-ink/40" : "text-[var(--study-blue)]"}`}>{g.label}</div>}
                {row(g.media, g.muted, true)}
              </div>
            ))}
          </div>
        ) : (
          row(visual.media ?? [])
        )}
        <figcaption>{caption}</figcaption>
        {visual.details && <Details details={visual.details} />}
      </figure>
    );
  }
  if (visual.zoomOnly && visual.details) return <div className="[&>div]:pt-0"><Details details={visual.details} /></div>;
  /* one picture with notes: the numbers sit on it and each note opens beside its number, inside the picture */
  if (visual.notes?.length) {
    return (
      <figure className="space-y-3">
        <NoteStage notes={visual.notes}>
          {(layer) => (
            <div className={visual.plain ? undefined : "study-shot"}><div className={`relative ${visual.small ? "mx-auto max-w-[520px]" : ""}`} data-note-wide="">
              <MediaView media={visual.media} />
              {layer(0, { frame: false, count: 1, wide: true })}
            </div></div>
          )}
        </NoteStage>
        <figcaption>{caption}</figcaption>
        {visual.details && <Details details={visual.details} />}
      </figure>
    );
  }
  return (
    <figure className="space-y-3">
      <div className={`${visual.plain ? "" : "study-shot"} ${visual.small ? "max-w-[520px]" : ""}`}><MediaView media={visual.media} /></div>
      <figcaption>{caption}</figcaption>
      {visual.details && <Details details={visual.details} />}
    </figure>
  );
}

/* zoom-ins under a picture: one part of the screen enlarged, the reason beside it (lib/works.ts, Detail). A wide strip sits above its words; anything else sits beside them. */
function Details({ details }: { details: Detail[] }) {
  return (
    <div className="space-y-6 pt-5">{/* was 32px apart and 24px under the caption, which read as a new section starting (Margaret, 2026-12-10) */}
      {details.map((d) => {
        const [W, H] = SIZES[d.src] ?? [1600, 1000];
        const [x, y, w, h] = d.crop;
        const aspect = (W * w) / (H * h);
        const strip = aspect > 2.6;
        return (
          <div key={d.title} className={strip ? "space-y-4" : "grid items-center gap-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-10"}>
            <div className="relative overflow-hidden rounded-[6px]" style={{ aspectRatio: `${aspect}` }}>{/* no border: on a dark crop the hairline read as a white outline (Margaret, 2026-12-11) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.src} alt={d.alt} loading="lazy" className="absolute max-w-none" style={{ width: `${10000 / w}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` }} />
            </div>
            <div className="space-y-1">
              <h3 className="study-body font-medium text-ink">{d.title}</h3>
              <p className="study-body text-ink/70"><Marked text={d.body} /></p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* an essay section: title, paragraphs (a "Decision:" paragraph gets the
   word as a label), an optional numbered list or titled parts, and a visual */
/* a paragraph that opens with one of these gets the phrase as a label beside
   it: the decision, and what she learned from it (the doc's two beats, 2026-11-02) */
const PARA_LABELS = ["Decision:", "What I learned:", "Insight:", "Tradeoff:", "Question:"] as const;

function EssayBlock({ block }: { block: Extract<Block, { type: "essay" }> }) {
  const visual = block.visual && <VisualView visual={block.visual} />;
  const extra = block.extraVisual && <VisualView visual={block.extraVisual} />;
  /* the visual beside the text (Mark's Setup: the phone on the right, the
     words on the left; Margaret, 2026-11-02) */
  /* what section this is, in grey over the heading: the group's own label, or the rail's name for it */
  const kicker = block.eyebrow ?? (typeof block.rail === "string" ? block.rail : null);
  const head = (
    /* one rhythm for a section (Margaret, 2026-12-10: the spacing between the label, the heading and the text under it
       looked off): the label sits 6px over its heading, as part of it; the body starts 16px under the heading; a visual
       stands 32px clear of the words; its caption 12px under it. Before, the label floated 12px off the heading and
       the body 24px under it, so the label read as belonging to neither. */
    <header className="flex flex-col gap-[6px] pb-0 [&+p]:!mt-4 [&+div]:!mt-4">
      {kicker && <p className="study-kicker">{kicker}</p>}
      <SectionLabel>{block.title}</SectionLabel>
    </header>
  );
  if (block.visualSide && visual) {
    return (
      <section className="space-y-6">
        {head}
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,34%)] md:items-start md:gap-10">
          <div className="space-y-6">
            {block.body?.map((para, i) => <p key={i} className="study-body whitespace-pre-line text-ink/70"><Marked text={para} /></p>)}
          </div>
          <div>{visual}</div>
        </div>
      </section>
    );
  }
  return (
    <section className="space-y-6">
      {head}
      {block.visualFirst && visual}
      {block.body?.map((para, i) => {
        const label = PARA_LABELS.find((l) => para.startsWith(l));
        const text = label ? para.slice(label.length).trim() : para;
        const after = block.visualAfter === i && visual ? <div className="pt-6 pb-2">{visual}</div> : null;
        /* a real box per paragraph (display: contents swallowed the section's
           vertical rhythm, so every gap collapsed; Margaret, 2026-10-29) */
        /* the decision and the lesson are CALLOUT boxes in the study's accent
           (feedback, 2026-11-04: turn key points into callouts) */
        /* the closing "Next time" line is an ordinary paragraph at the body size: a smaller size here made four sizes in one short section (Margaret, 2026-11-14) */
        if (para.startsWith("Next time:")) {
          return (
<p key={i} className="study-body text-ink/70">
              <span className="text-ink">Next time, </span>
              <Marked text={para.slice("Next time:".length).trim()} />
            </p>
          );
        }
        return label ? (
          /* ONE LOOK FOR EVERY LABELLED THOUGHT (Margaret, 2026-12-11: "the insight, decision, and tradeoff portion, the design language there isn't really clear",
             look at Rachel Chen again, and keep it one language with Mark). Until now each kind had its own treatment (a big line, a hairline rule, a dotted
             rule, a smaller grey size), which read as four unrelated things. Rachel Chen's studies use a single pattern throughout: a small grey label and one
             line in ink, at one size. So every thought is now the same row: its name in the grey label column, the sentence in ink at the body size, under a
             hairline, which is also how the Team / Timeline / Scope credits and the numbered lists on every study are drawn. Only a Question differs, in italics. */
          <div key={i} className="study-row">
            <div className="grid gap-x-8 gap-y-1 border-t border-hairline pt-3 md:grid-cols-[84px_minmax(0,1fr)]">
              <p className="study-label md:pt-[3px]">{label.slice(0, -1)}</p>
              <p className={`study-body text-ink ${label === "Question:" ? "italic" : ""}`}><Marked text={text} /></p>
            </div>
            {after}
          </div>
        ) : (
          <div key={i} className="space-y-6">
            <p className="study-body whitespace-pre-line text-ink/70"><Marked text={text} /></p>
            {after}
          </div>
        );
      })}
      {block.items && (
        /* three items sit three up; otherwise two columns (Margaret, 2026-11-02: "optimize for 3 when it is 3") */
        <ol className={`grid gap-6 md:gap-8 ${block.items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {block.items.map((it) => (
            <li key={it.num} className="space-y-1 border-t border-hairline pt-3">
              <span className="study-label">{it.num}</span>
              <h3 className="study-body font-medium text-ink">{it.title}</h3>
              <p className="study-body text-ink/70"><Marked text={it.body} /></p>
            </li>
          ))}
        </ol>
      )}
      {block.parts && (
        <div className="space-y-6">
          {block.parts.map((pt) => (
            <div key={pt.title} className="space-y-2">
              <h3 className="study-body font-medium text-ink">{pt.title}</h3>
              <p className="study-body text-ink/70"><Marked text={pt.body} /></p>
            </div>
          ))}
        </div>
      )}
      {!block.visualFirst && block.visualAfter === undefined && visual && <div className="pt-2">{visual}</div>}
      {extra && <div className="pt-2">{extra}</div>}
    </section>
  );
}

/* the outcome strip: a few short facts under the credits, data treatment */
function StatsBlock({ block }: { block: Extract<Block, { type: "stats" }> }) {
  return (
    <ul className="grid gap-6 md:grid-cols-3 md:gap-8">
      {block.items.map((it) => (
        <li key={it.label} className="space-y-1 border-t border-hairline pt-3">
          <div className="text-[length:var(--type-large)] font-medium leading-none tracking-[-0.015em] text-ink">
            {it.href ? (
              <a href={it.href} target="_blank" rel="noopener noreferrer" className="text-link">{it.value}</a>
            ) : it.value}
          </div>
          <div className="study-label">{it.label}</div>
        </li>
      ))}
    </ul>
  );
}

/* the "also" strip: the work beside the product story, compact on purpose -
   three up, each an image at its own aspect, a name, and one line, so it
   reads as a footnote to the solution rather than more of it (Chris
   Pramana's feedback, 2026-10-26) */
function AlsoBlock({ block }: { block: Extract<Block, { type: "also" }> }) {
  const items = HIDE_NEEDS ? block.items.filter((it) => it.media.src !== "NEED") : block.items;
  return (
    <section className="space-y-6">
      <SectionLabel>{RAIL_NAMES.also}</SectionLabel>
      {block.intro && <p className="study-body text-ink/70">{block.intro}</p>}
      <ul className="grid gap-6 pt-2 md:grid-cols-3 md:gap-8">
        {items.map((it) => (
          <li key={it.name} className="space-y-3">
            {/* one 4:3 frame per item, the image or video covering it, so the
                three names sit on one line whatever the sources' shapes */}
            <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-placeholder/40">
              {it.media.video ? (
                <video src={it.media.src} poster={it.media.poster} controls preload="metadata" playsInline className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <Image src={it.media.src} alt={it.media.alt} fill sizes="(max-width: 768px) 92vw, 18vw" className="object-cover" />
              )}
            </div>
            <h3 className="study-body font-medium text-ink">
              {it.href ? <a href={it.href} target="_blank" rel="noopener noreferrer" className="text-link">{it.name}</a> : it.name}
            </h3>
            <p className="study-small text-ink/50">{it.line}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ArtifactGridBlock({ block }: { block: Extract<Block, { type: "artifactGrid" }> }) {
  /* a masonry: three columns, every image at its own aspect, stacked -
     nothing cropped or forced into a square (Margaret, 2026-10-08).
     HIDE_NEEDS drops empty slots. */
  const media = HIDE_NEEDS ? block.media.filter((m) => m.src !== "NEED") : block.media;
  return (
    <section className="columns-2 gap-3 md:columns-3 md:gap-4">
      {media.map((m) => {
        const [w, h] = SIZES[m.src] ?? [1200, 900];
        return (
          <div key={m.src + m.alt} className="mb-3 break-inside-avoid overflow-hidden rounded-[4px] bg-placeholder/40 md:mb-4">
            {m.src === "NEED" ? (
              <span className="grid aspect-[4/3] place-items-center px-4 text-center text-label uppercase text-ink/40">NEED · {m.alt}</span>
            ) : (
              <Image src={m.src} alt={m.alt} width={w} height={h} sizes="(max-width: 768px) 46vw, 19vw" className="block h-auto w-full" />
            )}
          </div>
        );
      })}
    </section>
  );
}

function WipBlock({ block }: { block: Extract<Block, { type: "wip" }> }) {
  /* one quiet line - no box, no icon, no emphasis */
  return (
    <p className="study-small text-ink/50">
      This study is being written. For the full story in the meantime,{" "}
      <a href={`mailto:${block.email}`} className="text-link">
        {block.email}
      </a>
      .
    </p>
  );
}

export function Blocks({ work }: { work: Work }) {
  return (
    <div className="space-y-[96px]"> {/* a new chapter gets clear air; a continuation (below) sits at about half that. Was 120px and 72px, then 176px and 104px for an hour ("too much"): Margaret, 2026-12-10, "a little cramped, more space between sections" */}
      {visibleBlocks(work).map((b, i) => {
        const id = `block-${i}-${b.type}`;
        switch (b.type) {
          case "context":
            return <div key={id} id={id}><ContextBlock block={b} /></div>;
          case "brief":
            return <div key={id} id={id}><BriefBlock block={b} /></div>;
          case "problem":
            return <div key={id} id={id}><ProblemBlock block={b} /></div>;
          case "lessons":
            return <div key={id} id={id}><LessonsBlock block={b} /></div>;
          case "solution":
            return <div key={id} id={id}><SolutionBlock block={b} /></div>;
          case "also":
            return <div key={id} id={id}><AlsoBlock block={b} /></div>;
          case "essay":
            /* a section that continues the one above it (no rail entry of its own) sits closer to it than a new chapter does, so a group reads as a group */
            return <div key={id} id={id} className={b.rail === null && i > 0 ? "!mt-[56px]" : undefined}><EssayBlock block={b} /></div>;
          case "stats":
            return <div key={id} id={id} className="!mt-[56px] [&+div]:!mt-[72px]"><StatsBlock block={b} /></div>; /* the numbers strip belongs to the section above it; with a full gap on both sides it left the widest hole on the page */
          case "artifactGrid":
            return <div key={id} id={id}><ArtifactGridBlock block={b} /></div>;
          case "wip":
            return <div key={id} id={id}><WipBlock block={b} /></div>;
        }
      })}
    </div>
  );
}

/* ---------- section rail ---------- */

/* on phones the Return arrow shows once the page has scrolled past where
   the nav pill leaves (the same 160px), rising in; at the top the pill's
   own wordmark is the way home, so the arrow would only double it. On
   desktop Return is always there (2026-11-02). */
const RETURN_AT = 160;
function useScrolledPast(px: number) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = (e?: Event) => {
      const t = e?.target;
      const el = t && t !== document ? (t as Element) : document.scrollingElement;
      if (!el || !(el instanceof Element)) return;
      setOn(el.scrollTop > px);
    };
    read();
    document.addEventListener("scroll", read, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", read, { capture: true });
  }, [px]);
  return on;
}

export function SectionRail({ work, onReturn }: { work: Work; onReturn?: () => void }) {
  const entries = railEntries(work);
  const reduce = useReducedMotion();
  const on = useScrolledPast(RETURN_AT);
  /* the return arrow (a left hook) on its own - no word (Margaret,
     2026-10-21) and no circle around it either (2026-10-28: "keep the icon,
     remove the button"); the name survives for screen readers */
  const returnLabel = (
    <svg width="18" height="18" viewBox="0 0 14 14" fill="none" aria-hidden className="shrink-0">
      <path d="M5.5 3.5 2 7l3.5 3.5M2 7h7a3 3 0 0 1 0 6H8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  /* a generous hit area, nothing drawn but the icon */
  const bare =
    "grid place-items-center transition-colors duration-300 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  /* phones: the arrow scrolls over images, so it sits on a soft frosted
     spot - a blur and a little white, no outline, no shadow - that keeps
     it legible over a dark screenshot without reading as a button */
  const phoneBare = `${bare} h-[44px] w-[44px] -ml-[13px] rounded-full bg-white/60 text-ink/80 backdrop-blur-md`;
  const railBare = `${bare} h-[36px] w-[36px] -ml-[9px] text-ink/60`;
  /* the phone arrow rises in once scrolled, and is not a target until it has;
     the desktop one is simply there (Margaret, 2026-11-02: the thing that
     fades in on scroll is the minimap's back-to-top pill, not Return) */
  const reveal = {
    initial: false as const,
    animate: { opacity: on ? 1 : 0, y: on ? 0 : 10 },
    transition: { duration: reduce ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] as const },
    style: { pointerEvents: on ? ("auto" as const) : ("none" as const) },
  };
  /* the section links now live on the ASCII minimap (AsciiScrollbar), at the
     rows their sections land on (Margaret, 2026-10-21); the rail keeps Return,
     above the minimap and aligned with its labels. A thin work with one entry
     has no minimap labels to speak of, so Return is all it shows either way. */
  void entries;

  return (
    <>
    {/* phones: the minimap is hidden and the nav pill leaves on scroll, so the
        Return arrow sits pinned at the bottom-left once the page has scrolled */}
    <motion.div {...reveal} className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-[var(--inset)] z-40 lg:hidden">
      {onReturn ? (
        <button type="button" onClick={onReturn} aria-label="Return" className={phoneBare}>
          {returnLabel}
        </button>
      ) : (
        <TransitionLink href="/" aria-label="Return" className={phoneBare}>
          {returnLabel}
        </TransitionLink>
      )}
    </motion.div>
    <nav
      aria-label="Case study"
      className="fixed left-[var(--inset)] top-[21vh] z-30 hidden lg:block"
    >
      {onReturn ? (
        <button type="button" onClick={onReturn} aria-label="Return" className={railBare}>
          {returnLabel}
        </button>
      ) : (
        <TransitionLink href="/" aria-label="Return" className={railBare}>
          {returnLabel}
        </TransitionLink>
      )}
    </nav>
    </>
  );
}

/* ---------- next ---------- */

/* the way on from a study: previous on the left, next on the right, walking
   the open studies in their index order (Margaret, 2026-10-21). Only
   studies with a page count; the first has no previous and the last no next. */
export function NextWork({ slug }: { slug: string }) {
  const open = indexWorks.filter((w) => !w.comingSoon);
  const i = open.findIndex((w) => w.slug === slug);
  const prev = i > 0 ? open[i - 1] : null;
  const next = i >= 0 && i < open.length - 1 ? open[i + 1] : null;
  if (!prev && !next) return null;
  const cls = "text-label uppercase text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";
  return (
    <p className="mt-[8vh] flex items-center justify-between gap-6 border-t border-hairline pt-6">
      <span>
        {prev && (
          <Prox baseOpacity={0.6} maxScale={1} radius={140}>
            <TransitionLink href={`/works/${prev.slug}`} className={cls}>
              Previous · {prev.title}
            </TransitionLink>
          </Prox>
        )}
      </span>
      <span className="text-right">
        {next && (
          <Prox baseOpacity={0.6} maxScale={1} radius={140}>
            <TransitionLink href={`/works/${next.slug}`} className={cls}>
              Next · {next.title}
            </TransitionLink>
          </Prox>
        )}
      </span>
    </p>
  );
}
