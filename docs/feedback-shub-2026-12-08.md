# Shub's portfolio feedback - tracker (2026-12-08)

Shub Gaur (SpaceX, connected to Cursor's design team) reviewed the
portfolio on 2026-12-08. Logged on 2026-12-10 from Margaret's summary and
then checked against the Granola transcript (note `not_mqb1f5gdi8zfw6`).
Everything below is paraphrase, not quotation.

Status key: TODO / DOING / DONE / NEEDS MARGARET (a decision or content
only she can supply) / HERS (offline, not a site change).

## Case-study story

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| S1 | The studies undersell the effort and the thinking: they show outputs, not how the problem was found | DOING | Mark first. Copy draft in `docs/content/mark-v2-draft.md`, proposed block order in S3. Nothing is in `lib/works.ts` yet. |
| S2 | Front-load the empathy work: who she talked to and what she learned | NEEDS MARGARET | The draft opens on her involvement and the research, with NEED where the facts are hers: how many people, who they were, what she observed, why she joined. |
| S4 | Be more selfish in the setup: her involvement, what drew her in, why she was chosen. If BUILD assigned her, say so briefly | NEEDS MARGARET | The draft's Setup opens on her; the reason is a NEED. |
| S3 | Explorations are strong; move the sketches up beside a high-level explorations section | NEEDS MARGARET | Proposed order for Mark: research, problem, a quick sweep of explorations (sketches included), solution. Listed in the draft; nothing moved until she approves. It reverses part of Michelle Liu's 2026-11-14 note (finished work second), so the Shipped phone's place is her call. |

## Copy

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| W1 | About twice as concise | NEEDS MARGARET | `docs/content/mark-v2-draft.md` third pass: the study told in ten headings that stand alone, one sentence at most under each, and the reasons moved into annotations. Awaiting her approval. |
| W2 | The copy reads cushioned, as if she hedges on everything; say plainly what she did and that it was good, with conviction in her own insight, without making anything up | NEEDS MARGARET | Second pass of the draft (2026-12-10): she is the subject of every proposed sentence, and a table lists the hedging patterns removed. Claims the draft cannot verify are marked CHECK. |
| W3 | Apply the same pass to Traeco, Atlix and Prosaic | TODO | After Mark is approved. |

## Solution screens

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| A1 | Annotations in the margins that explain the micro decisions, shown visually rather than as plain text | DOING | First round (leader lines, brackets, a lens, a veil, on white) rejected by Margaret on 2026-12-10. Her direction: the phones stay on the wall background, and each annotation is a pop-up. Refined the same day: no shake, the ASCII load-in is on the words only, the numbers fade in one by one on scroll, a note opens only on hover, the site's cursor pill (the dog's) beside the mouse says "Hover over to see my notes", the load-in plays every time a note is opened, no line joins a number to its note, she chose the paper surface, an open note can be dragged inside its visual, and each visual has a switch that hides its notes. Second round at `/preview-lab/annotations`: that behaviour on three surfaces (paper, ink, glass), with placeholder notes written as design reasoning for her to replace. She picks a surface; then it is built into the study. |
| A3 | ASCII reference for the site: https://github.com/yusen-dev/living-ascii | LATER | Margaret, 2026-12-10: to be tackled after the case studies are fleshed out. Not looked at yet. |
| A2 | The real annotation notes ("why a 2x4 grid", "why the covers look like this") | NEEDS MARGARET | Placeholders marked NEED in the prototypes; the reasoning is hers to write. |

## Same session, Margaret's own asks

| # | Item | Status | Notes |
| --- | --- | --- | --- |
| M1 | Disciplines: Shub said filterable pills or tags, or remove the row; a comma-separated list reads as fluff. Margaret chose static tag chips, quiet, in the study's accent | DONE | `components/works/CaseStudyContent.tsx`. No filtering. Traeco's row is labelled "Scope" and gets the same chips. |
| M2 | The card-grid exploration screen with its four empty squares filled by the two covers repeated | DONE | `public/images/mark/explore-library-grid-filled.png`, used by the Mark study; the original file is kept. |

## Hers, from the call

- Send Shub the portfolio for an async language and content pass (the video did not reach him).
- Tell him when it is ready for Cursor's designers to look; he said to allow about a week.
- Study the portfolios of designers Cursor hired; he named Peng for visual craft.

## 2026-12-10, late: where things stand

- Annotations: built as a study component (`components/works/Notes.tsx`); gallery rows take an optional `notes` list. Not yet on the live study.
- Copy: fourth pass in `docs/content/mark-v2-draft.md`. Margaret kept the live section order (Shub had suggested opening on how she found the problem) and asked for one or two sentences of context per section, after Rachel Chen's studies.
- Margaret approved the fourth pass; it and the notes are in `lib/works.ts` (Mark) and the preview route is deleted. Credits on every study now read Timeline, Team, Scope (role plus disciplines in one column). Next: the same copy pass for Traeco, Atlix and Prosaic.

## 2026-12-10, night: the other three studies

- Drafts of the same treatment for Traeco, Atlix and Prosaic are in `lib/works-v2-drafts.ts`, previewed at `/works/traeco-v2`, `/works/atlix-v2` and `/works/prosaic-v2`. Not approved; the live studies are unchanged. Delete the drafts file and the three preview folders once the copy moves into `lib/works.ts`.
- Notes now also work on a single image and on a row of wide screenshots (the card opens inside the picture, beside its number). Videos and coded animations cannot carry notes.
- Mark's Scope is Product Design, Brand, Packaging, Pitch Deck (UI/UX dropped as the same thing as Product Design).
