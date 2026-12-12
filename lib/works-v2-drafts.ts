import { getWork, type Block, type Detail, type StudyNote, type Work } from "@/lib/works";

/*
  THE LIVE CASE STUDIES (since 2026-12-11, when Margaret said to "ship everything to main and make sure it's live"). The Traeco, Mark, Atlix and
  Prosaic studies at /works/<slug> are built here, as edits laid over each study's base in lib/works.ts: app/works/[slug]/page.tsx asks
  studyFor(slug) first and falls back to getWork. The cards, the works index and link previews still read lib/works.ts directly.
  This began on 2026-12-10 as preview-only drafts at /works/<name>-v2 after Shub Gaur's review (docs/feedback-shub-2026-12-08.md); those
  preview routes are gone. Folding these edits into lib/works.ts itself, and deleting this file, is still to do.

  Most sentences are hers, shortened in place. Lines marked DRAFTED BY CLAUDE (the tradeoffs) and the note and zoom-in copy read off the
  screens went live with her go-ahead and are still hers to rewrite. [CHECK] marks a fact to confirm with her.
*/

type Essay = Extract<Block, { type: "essay" }>;
type Edit = { title?: string; body?: string[]; notes?: StudyNote[]; extra?: Essay["extraVisual"] | null; /* null takes the live section's second visual away */ remove?: boolean; /* drops the live section itself */ plain?: ("visual" | "extra")[]; /* which of the section's pictures already have a background of their own and get no backdrop */ items?: Essay["items"]; drop?: ("visualAfter")[]; eyebrow?: string; before?: Essay[]; after?: Essay[]; details?: Detail[]; rail?: string; railGroup?: string; railChild?: boolean; visual?: Essay["visual"]; visualAfter?: number;
  /* which of the live section's notes (0-based) are KEY: printed under the picture as well as on it */
  keys?: number[] };

/* each edit is keyed by the start of the live section's heading, so a heading that changes in lib/works.ts fails loudly here */
function rewrite(slug: string, edits: Record<string, Edit>): Work | undefined {
  const work = getWork(slug);
  if (!work) return undefined;
  const used = new Set<string>();
  const blocks = work.blocks.flatMap((b): Block[] => {
    if (b.type !== "essay") return [b];
    const key = Object.keys(edits).find((k) => b.title.startsWith(k));
    if (!key) return [b];
    used.add(key);
    const e = edits[key];
    if (e.remove) return [...(e.before ?? []), ...(e.after ?? [])];
    const withNotes = e.notes && b.visual && (b.visual.kind === "gallery" || b.visual.kind === "image") ? { ...b.visual, notes: e.notes } : b.visual;
    const keyed = e.keys && withNotes && (withNotes.kind === "gallery" || withNotes.kind === "image") && withNotes.notes ? { ...withNotes, notes: withNotes.notes.map((n, i) => (e.keys!.includes(i) ? { ...n, key: true } : n)) } : withNotes;
    const visual = e.details && keyed && (keyed.kind === "gallery" || keyed.kind === "image") ? { ...keyed, details: e.details } : keyed;
    const plainOf = <V extends Essay["visual"]>(v: V, which: "visual" | "extra"): V => (v && v.kind === "image" && e.plain?.includes(which) ? { ...v, plain: true } : v);
    return [...(e.before ?? []), { ...b, rail: e.rail ?? b.rail, railGroup: e.railGroup ?? b.railGroup, railChild: e.railChild ?? b.railChild, eyebrow: e.eyebrow ?? b.eyebrow, extraVisual: plainOf(e.extra === null ? undefined : e.extra ?? b.extraVisual, "extra"), title: e.title ?? b.title, body: e.body ?? b.body, items: e.items ?? b.items, visual: plainOf(e.visual ?? visual, "visual"), ...(e.drop?.includes("visualAfter") ? { visualAfter: undefined } : {}), ...(e.visualAfter !== undefined ? { visualAfter: e.visualAfter } : {}) }, ...(e.after ?? [])];
  });
  const missed = Object.keys(edits).filter((k) => !used.has(k));
  if (missed.length) throw new Error(`v2 draft for ${slug}: no section starts with ${missed.join(" / ")}`);
  return { ...work, blocks };
}


/* Traeco, second pass (2026-12-10): reworded after the way Margaret tells it in her interview deck (Figma "Interview
   Decks", the Traeco slides): savings were easy and getting teams to act was the hard part, for three reasons that
   become the three decisions (onboarding, hierarchy, trust). Headings and sentences marked "deck" are hers from the slides. */
/* the 22% to 71% stat is left out of the draft's numbers strip too: Margaret, 2026-12-10, "I'm not really sure about the usability metric". The live study still shows it. */
export const traecoV2 = () => { const w = problemThenShipped(traecoDraft()); return w && { ...w, backdrop: true, blocks: w.blocks.map((b) => (b.type === "stats" ? { ...b, items: b.items.filter((it) => !it.value.includes("22%")) } : b)) }; };
const traecoDraft = () => rewrite("traeco", {
  "Traeco is a dashboard": { body: [
    /* TIGHTENED (Margaret, 2026-12-11: "the content in it is good, but try to cut down the fluff", and after Shub Gaur, the language should sound confident). Every sentence in this draft was cut in place the same day; nothing was added. */
    "I was cofounder and sole designer, and I designed and built the product, the design system and the website.",
    "Showing savings was easy, and getting teams to act on them was the hard part.", // deck
    "Designing for trust is a rare design challenge, and this was a problem I had faced myself and one the industry still hasn't fixed.", // Margaret, 2026-12-10, tightened 2026-12-11
  ] },
  /* deck, "What shipped". Its fourth item is Evals; the live study has Quality budgets there. [CHECK with Margaret which is current] */
  "I designed and built the dashboard": { title: "Together, the product takes a team from visibility to action", items: [
    { num: "01", title: "Home", body: "See what you could save." },
    { num: "02", title: "Recommendations", body: "Decide with cost, quality and confidence side by side." },
    { num: "03", title: "Agent detail", body: "Check that nothing got worse." },
    { num: "04", title: "Evals", body: "Judge quality against your own criteria." },
  ] },
  "Teams knew agent costs": { /* the year-of-budget graphic replaces the discovery-calls fan (2026-12-11); ResearchList.tsx is kept, unused */ visual: { kind: "animation", name: "budget-burn", caption: "" }, title: "Teams could see what their agents cost, but nothing told them what to change", body: [
    "We were 50+ calls into looking for a startup idea when our own AI agents started costing us more every week, and plenty of tools could show us the bill.",
    /* the eleven industries moved out of the prose and into the graphic (2026-12-10: too wordy, not enough on the visuals) */
    /* Margaret, 2026-12-11: "just be like, other companies and startups were feeling this too, including evidence maybe". The evidence is Cloudera's 2026 research as reported by IT Pro (read 2026-12-11): "Nearly nine-in-ten (89%) organizations have scaled back or been forced to redesign AI plans due to token costs this year". */
    "Uber [used up its 2026 AI coding budget by April](https://finance.yahoo.com/markets/stocks/articles/uber-stock-drops-reportedly-caps-190100595.html), and other companies and startups were feeling it too: [nearly nine in ten organisations scaled back or redesigned their AI plans over token costs](https://www.itpro.com/uk/technology/artificial-intelligence/ais-price-tag-is-starting-to-shape-its-path-through-the-enterprise-89-percent-of-enterprises-have-scaled-back-ai-deployments-over-token-costs-and-theyre-still-struggling-to-track-spending) that year, according to Cloudera.",
  ] },
  "Because it was not urgent": { visualAfter: 0, /* the insight, then the visual, then the decision and its tradeoff (Margaret, 2026-12-10) */ rail: "Fast setup", railGroup: "Decisions", railChild: true, title: "Speed matters to engineering teams, so I made setup two lines of code", body: [
    /* THIRD PASS (2026-12-10): the way Rachel Chen talks a decision through (rachelchen.tech/projects/openai), inside Margaret's own statement headings, which she kept: the insight that caused it, the decision, and the tradeoff said plainly, each as a labelled line */
    "Insight: Arduous onboarding slows down fast-moving teams.", // deck
    "Decision: Traeco wraps the Anthropic client a team already uses, and our engineers joined onboarding calls so teams could start right away.", // deck
    "Tradeoff: Setup this simple made trust harder to establish, so we had to reassure many teams that it was safe and that we took no proprietary data.", // Margaret, 2026-12-10
  ] },
  /* DECISION 2 IS ONE SECTION NOW (Margaret, 2026-12-11: "we don't need the decision 2 exploration and then the before and after ... the before-and-after
     visual is enough ... we don't need to see the first initial dashboards"). The early Slash and first-Traeco screens and their four notes are gone from the
     draft; the one sentence they carried opens the insight. */
  "The early home screens": { remove: true },
  "I cut the home screen": { visualAfter: 0, eyebrow: "Decision 2", rail: "Home screen", railChild: true, body: [
    "Insight: Our early dashboards showed every number we had, so the one that mattered got lost. What makes a product usable and what makes it worth paying for are two lists, and the second is always shorter.",
    "Decision: Home leads with savings available, then top recommendations and a spend breakdown.", // deck
    /* DRAFTED BY CLAUDE for her to correct (Margaret, 2026-12-11: "come up with a copy of the missing yellow ones yourself"); built from her own note that the at-a-glance tiles "made the product usable but were not what people would pay for, so they moved one click deeper" */
    "Tradeoff: The numbers that make the product usable moved one click deeper, so the full picture takes more looking for.",
  ],
  /* ONE ZOOM, NO SECOND FULL SCREEN (Margaret, 2026-12-11: "you're showing me the same thing over and over again ... you either have to zoom in and do it with a
     purpose"). The slider already shows the whole home that shipped, so the still of it is gone and only the part this decision is about is enlarged.
     Placeholder wording from what the screen shows, for her to rewrite. */
  extra: { kind: "image", zoomOnly: true, media: { src: "/images/traeco/home-after.png", alt: "The Traeco home that shipped" }, details: [
    { src: "/images/traeco/home-after.png", alt: "The Savings available block on the Traeco home: $1,214 per month across three changes, each with its verdict, its saving and an Accept button", crop: [19.6, 20.6, 52, 44.4], title: "Savings come first, and each one is a click away", body: "Every change carries its verdict, its saving and an Accept button on one row." },
  ] } },
  "I showed quality next to cost": { visualAfter: 0, eyebrow: "Decision 3 · Solution",
  /* DEEPENING (2026-12-10, Margaret: "yes to traeco deepening"): the April card before the solution, and the Evals and Agent detail step after it, all from her interview deck (slides 16 and 18). */
  before: [{
    type: "essay", eyebrow: "Decision 3 · Exploration", rail: "Trust", railChild: true,
    title: "A recommendation is only as useful as people's trust in it", // deck
    body: [
      /* Margaret, 2026-12-10 */
      "In April each recommendation showed cost, quality and confidence as three columns of metrics. The data looked arbitrary and justified nothing, so I rewrote the card in plain sentences a team can take in at a glance.",
    ],
    /* no zoom-in here: it enlarged the middle of the same card it sat under (2026-12-11) */ visual: { kind: "image", media: { src: "/images/traeco/recommendation-april.png", alt: "The April 2026 recommendation card: Support Agent, switch GPT-4o to GPT-4o-mini, marked Ship with caution, with columns for cost, quality and confidence, a rationale, and Accept, Accept as canary, Reject and Defer" }, caption: "Before, April 2026.", notes: [
      { item: 0, title: "Quality as four metrics", body: "Preference, faithful, schema and p95 were the judge's words, and the card left a team to work out what they added up to.", at: [34.5, 28.5], side: "out" },
      { item: 0, title: "Confidence as statistics", body: "Medium came with a sample size and an interval, which says how sure the judge is only to someone who reads intervals.", at: [66, 28.5], side: "out" },
      { item: 0, title: "The verdict in a corner", body: "Ship with caution sat at the far right, away from the saving it qualified.", at: [86, 13], side: "out", key: true },
    ] },
  }],
  after: [{
    type: "essay", eyebrow: "Decision 3 · Guardrail", rail: null,
    title: "The team decides what good looks like, and every change is checked against it", // deck
    body: [
      /* cut 2026-12-10 (too wordy): the quality-budget defaults (2% judge preference, 2% faithfulness, no drop in structure, 200ms latency; API today, settings screen next). The zoom-ins carry the Evals detail. */
      "A team writes what a good answer looks like in one plain sentence, and the judge scores every change against it.",
    ],
    /* the Agent detail page is already the recording under Shipped, and the second Evals zoom said what the first did, so both are gone (2026-12-11) */
    visual: { kind: "image", details: [
      { src: "/images/traeco/evals-criteria-hd.png", alt: "One kind of request on the Evals page: Short factual lookups, with the criterion Correct value, cites source, under 40 words", crop: [2, 16, 96, 25], title: "One sentence is the whole criterion", body: "Each kind of request gets an example and one sentence, and the page suggests one where a team hasn't written it yet." },
    ], media: { src: "/images/traeco/evals-criteria-hd.png", alt: "The Traeco Evals page: three kinds of request, each with a box for what makes a good answer, one filled in, one with a suggested criterion, one skipped, and 33% coverage" }, caption: "The Evals page.", notes: [
      { item: 0, title: "In the team's own words", body: "A team writes the criterion as a plain sentence, so the judge scores against their idea of good and not ours.", at: [9, 28], key: true },
    ] },
  }],
  body: [
    "Insight: A cheaper agent that does worse work costs more than it saves, so teams didn't trust the advice.", // deck
    "Decision: Each recommendation says in plain sentences what it saves, what it does to quality and how sure we are.",
    /* DRAFTED BY CLAUDE for her to correct (same ask); the second half is what the shipped card shows in its How sure and Why rows */
    "Tradeoff: Plain sentences hide the raw metrics an engineer might want to check, so the card keeps the trace count and margin behind every verdict.",
  ],
  /* ONE VISUAL (2026-12-11, "the visuals just feel really redundant"): the open recommendation from her interview deck (slide 16), with its notes. The recording of
     the same card opening and the zoom-in on the same card are out of the draft, so the decision is April's card and then this one. */
  visual: { kind: "image", media: { src: "/images/traeco/recommendation-open-hd.png", alt: "An open Traeco recommendation, Route sentiment_analyzer to claude-3-haiku, marked Ship it, with rows for Saves, Quality, How sure, Why and On accept, and Defer, Reject and Accept buttons" }, caption: "After, as it shipped.", notes: [
    { item: 0, title: "Saves", body: "The saving comes first, per month and per request, because that is what a team opened the recommendation for.", at: [4.6, 33], side: "out" },
    { item: 0, title: "How sure", body: "Confidence comes with the number of traces and the margin behind it, so a team can tell a strong result from a thin one.", at: [4.6, 59], side: "out" },
    { item: 0, title: "Why", body: "The reasoning is written out in full, so an engineer can check it instead of taking the verdict on faith.", at: [4.6, 69], side: "out" },
    { item: 0, title: "On accept", body: "The card says what accepting will do before anyone presses the button.", at: [4.6, 85], side: "out" },
  ] }, extra: null },
  "It was the first product": {
  /* deck, "Results". 22% to 71% is the live study's stat; her deck's method note is still open. */
  before: [{
    type: "essay", rail: "Results",
    title: "Once teams could trust a recommendation, they acted on it", // deck
    body: [
/* Margaret, 2026-12-10: "I'm not really sure about the usability metric". The 22% to 71% line is out of this draft; what she can stand behind is below. The live study's stats and Results still carry 22% to 71%. */
      "In user tests within our cohort and with people we knew, testers said it was much simpler to understand what was going on.",
      "Traeco won the Audience Choice Award at LavaLab Demo Day, and we demoed it at Ring Office, Liquid AI and Three Palms.",
    ],
  }],
  body: [
    "It was also my first time using Claude Code, where real data showed me what only worked in Figma and every component had to work for one agent or for hundreds.",
  ] },
  /* HERS (Margaret, 2026-12-11), in place of "landing on agents sooner would have given us more time" and "I will commit to one idea earlier". The heading
     is drafted to match, for her to approve; the live heading is still "I learned that a product needs time spent on one idea". */
  "I learned that a product": { title: "I learned that a dashboard has to be something people would pay for", body: [
    "Next time: I will spend more time on every single design decision, and go much deeper into designing for trust and for saving people time and money.",
  ] },
});

/* Mark, DEEPER (2026-12-10, Margaret: "do the same deepening for mark"). The live study already walks both decisions through their explorations;
   what her interview deck has and the page lacks is why each direction won, who made the final call, the results, and two more things she learned.
   Every added sentence is from the Mark slides of the Figma "Interview Decks" file; [MAR] and [CHECK] are facts only she has. */
/* ORDER (Margaret, 2026-12-10: "do setup or problem first and then the solution / what shipped"): Setup, the stats, the Problem, and only then Shipped,
   followed by the decisions. This replaces the same day's Shipped-first try (after Rikki Mukherjee: get to the first design faster) and the live studies'
   Setup, Shipped, Problem (after Michelle Liu, 2026-11-14: lead with finished work). */
const problemThenShipped = (work: Work | undefined): Work | undefined => {
  if (!work) return work;
  const rail = (name: string) => work.blocks.findIndex((b) => b.type === "essay" && b.rail === name);
  const shipped = rail("Shipped"), problem = rail("Problem");
  if (shipped < 0 || problem < 0 || shipped > problem) return work;
  const blocks = work.blocks.filter((_, i) => i !== shipped);
  blocks.splice(problem, 0, work.blocks[shipped]); // problem's index dropped by one when Shipped left, so this lands right after it
  return { ...work, blocks };
};

export const markV2 = () => problemThenShipped(markDraft());
const markDraft = () => rewrite("mark", {
  /* her reason in her own voice (Margaret, 2026-12-10: "more whimsical, this sounds so deadpan", after Shub: confident but not dead) */
  "Mark is a bookmark and an app": { body: [
    "Eason Tang built it through TroyLabs' BUILD program, and I joined as one of its first product designers to design the library and the share cards.",
    "The founders were design-first to their core, which pulled me in right away because I truly believe design is a moat, and honestly the branding had me before the product did. I also love reading, so this one was an easy yes.",
  ] },
  "The bookmark saves the line": { body: [
    "Eason wanted what came after saving to feel as shareable as Spotify Wrapped, and my challenge was to design an app that is meant to be an afterthought to the physical experience of reading.", // deck, "Mark problem"
    "To get there I had to let go of my own assumptions about reading and note-taking.",
  ] },
  /* the testing line is hers (2026-12-10): "when we tested it in user interviews people spent more time figuring it out than they should" */
  "I first organised the library": { details: [
    { src: "/images/mark/library-bookshelf.png", alt: "One shelf of the bookshelf library: the Business folder as a row of book covers", crop: [3, 15, 97, 27], title: "Every folder was a shelf of covers", body: "It was the most stylised screen in the app and the closest to the brand, and it was also the one people took longest to work out in interviews." },
  ], body: [
    "I set the books on shelves the way they sit at home, and it was the most stylised screen in the app. When we tested it in user interviews, though, people spent more time figuring it out than they should have.",
  ] },
  "Next I tried card grids": { keys: [2] },
  "My first share cards were too plain": { keys: [0] },
  "The final library has three tabs": { keys: [2], details: [
    { src: "/images/mark/library-categories-hd.png", alt: "The top of the shipped library: the Recent, Categories and Books tabs over two category covers", crop: [0, 12.5, 100, 36], title: "Three tabs, and a cover for every category", body: "Recent, Categories and Books sit in one row, so any line is one tap from being found by book, by category or by note, and every category gets a cover two across so you recognise it the way you spot a book on a shelf." },
  ], after: [{
    type: "essay", eyebrow: "The library · Why this direction", rail: null,
    title: "I couldn't find the right structure on paper, and it only became obvious once I started building", // deck
    /* FOURTH TRY (Margaret, 2026-12-11: "repeating the same screens over and over again just doesn't work ... just be like" the sentence below). No picture:
       the three screens are already in the sections above this one. */
    body: [
      "The three tabs balance aesthetic taste and Mark's branding with being simple enough that users aren't confused.", // hers, 2026-12-11, without "felt like" (confident wording, after Shub)
    ],
  }] },
  /* the letter zoom-in is gone; its note is pinned instead (Margaret, 2026-12-10: "if you're going to highlight it just pin the annotation") */
  "The final share cards": { keys: [0], body: [
    "Each one copies a way you would write a thought down by hand, so sharing a line feels like sending it.",
  ], after: [{
    type: "essay", eyebrow: "The share cards · Why this direction", rail: null,
    title: "Restraint isn't always good taste, and a card has to be worth being seen with", // deck
    /* Eason's reason is hers (2026-12-10): "eason liked the new share cards better cuz it had personality" */
    body: [
      "My first share cards were plain and forgettable, and Eason liked the new ones better because they had personality, so he made the final call to ship them.",
    ],
  }, {
    type: "essay", rail: "Results",
    title: "My library and share cards shipped, and Mark kept growing", // deck
    body: [
      /* the units line is hers (2026-12-11); it replaces "had sold 12,000 units as of December 2026" [CHECK: sold and shipped may both be true] */
      "Mark was named one of TIME's Best Inventions of 2026, and the company has raised more than $1M. As of December 2026, Mark has shipped 5,000 units.",
    ],
  }] },
  "I learned that my own reading": { body: [
    "The right structure only showed itself once I was designing and building, and readers would have shown it to me sooner.",
    "My own taste also matters less than what pushes the product forward, and my job was to give my founder strong options.", // deck
    "Next time: I will put the screens in front of real readers much earlier.",
  ] },
});

/* ATLIX, SHORT (Margaret, 2026-12-11: "atlix can be short and sweet tho, it was just for a competition", then "try to be as least wordy as you can be ...
   for Atlix, it was like a competition, creating software for legislators"). One sentence a section, in the same order as the others, no labelled rows.
   The team's names are in the credits over the study, so the Setup sentence no longer lists them. Every sentence is hers, shortened or joined. */
export const atlixV2 = () => { const w = problemThenShipped(rewrite("atlix", {
  "Atlix is a dashboard": { visualAfter: 0, /* the live section shows its picture after the second paragraph, and this draft has one */ body: [
    "We built it for a student startup competition, where I was cofounder and design lead and designed the dashboard, brand and pitch deck.",
  ], notes: [
    { item: 0, title: "Two filters", body: "Region and issue are the only filters, the two questions a researcher arrives with.", at: [7, 31] },
    { item: 0, title: "Three ways to sort", body: "Most pressing, volume or fastest growing, so the same feed answers three different meetings.", at: [88, 14.5] },
    { item: 0, title: "One narrative per card", body: "Every card commits to one narrative, so the grid can be scanned like headlines.", at: [30, 42], key: true },
  ] },
  "Polls and reports arrive": { body: [
    "The brief was to empower the next generation through social media, and the local politicians we tested with said the hard part is turning data from everywhere into something they can act on in time.",
  ] },
  /* ONE BACKDROP FOR THE WHOLE PAGE (Margaret, 2026-12-11: "for one of the Atlix decision cards, the background is not the same as the rest of the Atlix page").
     The live picture is the card set on a grey frame; here it is the card alone (card-close.png) on the study's backdrop, at a card's size, with the four
     notes moved to the same places on the unframed picture. */
  "I put a plain summary first": { body: [
    "Researchers and advocacy groups didn't want another data tool to dig through; they wanted summaries they could trust.",
  ], visual: { kind: "image", small: true, media: { src: "/images/atlix/card-close.png", alt: "One Atlix card: the narrative, its sentiment split, who is talking, and the sources" }, caption: "One card: the narrative in plain words, its sentiment, who's talking, and the sources one click away.", notes: [
    { item: 0, title: "Topic and place first", body: "The small line names the issue and where it is happening before the headline says what people are saying.", at: [46, 11.7] },
    { item: 0, title: "How fast it is growing", body: "The arrow and the percentage show growth, and Pressing flags what needs attention first.", at: [79, 11.7] },
    { item: 0, title: "Who is talking", body: "The age group and the feelings in the posts, as three plain tags.", at: [35.9, 62.1] },
    { item: 0, title: "Sources one click away", body: "Reddit, X and news are named on the card, and View details opens the posts behind the summary.", at: [16.4, 82.4], key: true },
  ] } },
  "I cut each card down": { body: [
    "My first version had filters everywhere and charts on charts. What stayed is the topic, where it's happening, how fast it's growing and who's talking.",
  ], after: [{
    /* her photo and her words (Margaret, 2026-12-11: "add this image to atlix: we got world top finalist! beating out teams from harvard cornell oxford etc").
       The date and place are from the board the team is holding (May 18-21, 2026, Seoul) and the screen behind them (Asian Leadership Conference). */
    type: "essay", rail: "Results",
    title: "We were named a World Top Finalist in Seoul!", // the exclamation mark is hers (2026-12-11)
    body: [
      "Atlix finished ahead of teams from Harvard, Stanford, Cornell and Oxford at the 2026 Global Student Startup Competition.",
    ],
    /* the full width of the column again, as a shorter strip: the screen above the team's heads and the floor are cropped away (Margaret, 2026-12-11: first "it's kinda huge on the page", then "I want the width to be the same across the page, but you can make it thinner"); the uncropped photo is kept beside it */
    visual: { kind: "image", plain: true, media: { src: "/images/atlix/gssc-top-finalist-wide.jpg", alt: "The five Atlix teammates on stage at the 2026 Asian Leadership Conference in Seoul, holding a board that reads GSSC 2026 World Top Finalist" }, caption: "On stage at the Asian Leadership Conference in Seoul, May 2026." },
  }] },
  "I learned to start with small": { body: [
    "Early feedback was that we were frying fish too large, because our design partners in Taiwan and Telangana were big names.",
    /* hers (Margaret, 2026-12-11): "I'm aware that this looks entirely vibe-coded. This competition had a really fast turnaround, and I was also building something else during the semester. But obviously, if I could go back, I would spend a lot of time thinking about the craft and how the design reads into that trust." */
    "I'm aware this looks entirely vibe-coded: the competition had a really fast turnaround, and I was building something else during the same semester.",
    "Next time: I will spend far more time on the craft and on how the design earns trust, and iterate with small politicians before going for the big ones.",
  ] },
})); /* the timeline is hers (2026-12-11); the live study says only "2026" */
  return w && { ...w, backdrop: true, credits: w.credits.map((c) => (c.label === "Timeline" ? { ...c, value: "February to May 2026" } : c)) }; };

/* PROSAIC, SAME TREATMENT AS TRAECO (Margaret, 2026-12-11: "can we move on to prosaic next"). Each decision is an Insight, its visual, a Decision and a
   Tradeoff, in the one labelled-row look; the three decisions sit under Decisions on the scrollbar; one note per annotated screen is pinned.
   The Insight and Decision lines are her own sentences split in two. THE THREE TRADEOFFS ARE DRAFTED BY CLAUDE for her to correct (she asked for
   drafts of the missing ones on Traeco the same day); each is the plain cost of the decision above it, with no numbers.
   CUT AGAIN the same day ("as least wordy as you can be ... try to understand the narrative"). The narrative is hers: "how do I aggregate a lot of data
   for a lot of different things and design for trust and safety?" That question is now the second Setup sentence, in place of the placeholder. */
export const prosaicV2 = () => { const w = rewrite("prosaic-intelligence", {
  "Prosaic Intelligence is a public index": { body: [
    "It scores popular AI products on the risks everyday users face, and I designed and built the site in three days with Claude Code.",
    "The design question was how to bring a lot of data about a lot of different things into one place, and make it something people can trust.",
  ] },
  "AI safety results existed": { plain: ["visual"], /* Anantika's sketch is a photo of paper and needs nothing behind it (Margaret, 2026-12-11) */ body: [
    "[About two billion people use AI](https://menlovc.com/perspective/2026-the-state-of-consumer-ai/) for homework, health, money and relationships, so even a tiny failure rate reaches millions, and the labs mostly grade their own work.",
    "Anantika wanted one independent place to compare the published results by Sunday, and since the site names real companies, every number had to hold up.",
  ] },
  "Readers choose what they use AI for": { rail: "Your use case", railGroup: "Decisions", railChild: true, visualAfter: 0, body: [
    "Insight: A model can score well overall and still fail badly in one area, so a single ranking misleads.",
    "Decision: The page opens with a sentence to finish, Which AI is safest for, and the ranking reorders around your answer.",
    "Tradeoff: Readers make a choice before they see any ranking, one more step than a leaderboard asks.",
  ] },
  /* the chart card, the seven-risk grid and the two-model comparison are cards photographed on the site's own paper, which is already a backdrop (Margaret, 2026-12-11: "some of them already have a backdrop") */
  "I designed the site around an abacus": { plain: ["visual", "extra"], rail: "The abacus", railChild: true, visualAfter: 0, keys: [0], body: [
    "Insight: The founder wanted something people would talk about, and safety data about real companies has to feel precise.",
    "Decision: Beads carry the navigation and move with your cursor or the tilt of your phone.",
    "Tradeoff: A playful motif could read as unserious, so the beads stay out of the way of the data.",
  ], notes: [
    { item: 0, title: "The caveat comes first", body: "The sentence over the chart says how much the ranking can tell you before you read a single bar.", at: [26, 17] },
    { item: 0, title: "Headroom, not just rank", body: "The lighter cap on each bar is the distance to a perfect 100, so you see how far every product still has to go.", at: [8.7, 42] },
    { item: 0, title: "One line for the average", body: "A single dashed line marks the index average, so above and below read at a glance.", at: [80, 47.5] },
    { item: 0, title: "Sixteen colours, all checked", body: "Each product keeps its own colour and mark, and every one of them is checked for contrast.", at: [37.2, 77] },
  ] },
  "I made the build fail": { rail: "Build checks", railChild: true, visualAfter: 0, keys: [0], body: [
    "Insight: Every score had to trace back to a source, with one person building in three days.",
    "Decision: I designed in code and made the build stop on any wrong number or any colour that fails contrast.",
    "Tradeoff: Designing in code meant I narrowed early and explored less.",
  ], notes: [
    { item: 0, title: "The weights are public", body: "Every use case's weighting is published here, so nobody has to trust a hidden formula.", at: [57, 50] },
    { item: 0, title: "Equal by default", body: "General use weights all seven risks equally, because any other default would be us deciding which harms matter most.", at: [26, 59.5] },
  ] },
  "Each page type answers": { body: [
    "Readers arrive with one question and leave with three: which AI is safest, why, and what about the one I use.",
  ] },
  "The index shows patterns": { plain: ["visual"], body: [
    "A model can handle emotional distress well and still give unsafe medical advice, which is something a parent, a patient or a reporter can act on, so the design points back to the evidence instead of asking anyone to trust a single score.",
  ] },
  "I learned how much I can design": { body: [
    "This was a mini hackathon with real consequences, and I went from lo-fi to hi-fi fast.",
    "Next time: I will explore more iterations before narrowing, and work with the team for longer.",
  ] },
}); return w && { ...w, backdrop: true }; };

/* the study a /works/<slug> page shows: one of the four above, or undefined for every other slug */
export const studyFor = (slug: string): Work | undefined =>
  slug === "traeco" ? traecoV2() : slug === "mark" ? markV2() : slug === "atlix" ? atlixV2() : slug === "prosaic-intelligence" ? prosaicV2() : undefined;
