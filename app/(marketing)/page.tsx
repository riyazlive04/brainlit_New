import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { PillarIcon } from "@/components/brand/PillarIcon";
import { StoryVideo } from "@/components/sections/StoryVideo";
import { WhyNow } from "@/components/sections/WhyNow";
import { Comparison } from "@/components/sections/Comparison";
import { Journey } from "@/components/sections/Journey";
import { ThinkingDemo } from "@/components/sections/ThinkingDemo";
import { ProofStats } from "@/components/sections/ProofStats";
import { Gallery } from "@/components/sections/Gallery";
import { TestimonialDrum } from "@/components/sections/TestimonialDrum";
import { StudentProjects } from "@/components/sections/StudentProjects";
import { Testimonials } from "@/components/sections/Testimonials";
import { Pricing } from "@/components/sections/Pricing";
import { Community } from "@/components/sections/Community";
import { FinalCta } from "@/components/sections/FinalCta";
import { PILLARS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  // `absolute` bypasses the root layout's "%s · BrainLIT" template, which would
  // otherwise render "BrainLIT — AI Thinking Academy for children · BrainLIT".
  title: { absolute: `${SITE.name} - ${SITE.tagline}` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

/**
 * Homepage.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * THE HERO: COPY ON THE LEFT, THE FILM ON THE RIGHT
 *
 * The hero (headline, lead, both CTAs, trust facts) owns the first screen on
 * the left half; StoryVideo plays the 49s "idea flies" film in the right half
 * (below the copy on a phone). It autoplays muted, with a "Tap for sound"
 * button.
 * See components/sections/StoryVideo.tsx.
 *
 * Until Dec 2026 the hero sat over a scroll-driven three.js cinematic (later a
 * scrubbed video). Both are gone; the film sits beside the copy, not behind
 * it, because it carries its own captions and full-colour scenes.
 *
 * Two rules from that era still hold:
 *
 *   1. The lead paragraph is the LCP element. It is server-rendered text and it
 *      must stay that way. StoryVideo requests nothing until the page has
 *      loaded and the browser is idle — keep it that way.
 *   2. A large share of traffic arrives from an ad, on a phone, intending to
 *      book the webinar. The CTA is in the first viewport, not after the film.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ORDER IS THE ARGUMENT
 *
 * The sections below are sequenced as one continuous case, not grouped by type.
 * Read top to bottom it goes: something changed → here is what changed → we are
 * not what you think we are → here is what we do instead → here is the proof →
 * here is who we are → here is what it costs → here is the easy first step.
 *
 * Two rules held while assembling it:
 *   1. Every claim is followed by the evidence for it, not three screens later.
 *      ProofStats sits next to Testimonials and StudentProjects. Curriculum
 *      used to sit next to Journey for the same reason; it has since been cut.
 *   2. Nothing asks for money or an email before it has given something. The
 *      interactive demo comes before Pricing; the free guides come before the
 *      final CTA.
 *
 * Sections whose content has not been supplied render nothing — Gallery,
 * ProofStats, StudentProjects and Testimonials. The live page is therefore
 * shorter than this file suggests, and gets longer as real material arrives
 * rather than shipping placeholders. See content/home.ts. (Community is no
 * longer on that list: its WhatsApp invite exists now, so it renders.)
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHAT WAS CUT, AND WHY IT IS NOT COMING BACK BY ACCIDENT (Aug 2026)
 *
 * Fourteen blocks were removed as doing no work for the site's actual jobs — build
 * trust, capture leads, fill the webinar, convert to enrolment, show student
 * work. Recorded here so nobody re-adds them thinking they were an oversight:
 *
 *   - The 160svh spacer inside the cinematic zone. Dead markup: the zone's own
 *     height sets the scrub length, so the spacer bought no film and cost a
 *     screen of scroll. The zone also came down 400svh → 300svh.
 *   - TrustMarks. Third-party logos are the weakest trust signal available to
 *     us, and Testimonials and StudentProjects do that job far harder.
 *   - Library (podcast + articles). Right content, wrong container — it belongs
 *     on /podcast and /blog, which are still to be built.
 *   - HowItWorks. Its four steps were a strict subset of Journey's eight
 *     stages. Journey kept; the same argument is not made twice.
 *   - The Positioning block. It said "Thinking academy, not a coding academy" —
 *     which the philosophy screen says above it and Comparison proves in five
 *     rows below it. Three statements of one idea in a row.
 *   - Four of the seven items in FOUNDER.mission, which restated the seven
 *     pillars in the founder's voice one screen after the pillars themselves.
 *   - Resources ("Useful things, on the way"), removed at the client's request.
 *     Its guide list shipped empty — RESOURCES in content/home.ts has no
 *     entries — so the band was a heading promising future files next to a
 *     subscribe box. NOTE: it carried the only NewsletterForm on the site, the
 *     footer's signup having been removed separately, so the site now captures
 *     no email addresses at all. components/forms/NewsletterForm.tsx and
 *     /api/newsletter both still work; nothing renders them.
 *   - Transformation ("The same tool, used two completely different ways"),
 *     removed at the client's request. It was the before/after contrast on a
 *     child — asks for the answer → asks for options and chooses. TRANSFORMATION
 *     in content/home.ts is now unused; nothing renders it.
 *   - WebinarValue ("One hour, for parents…"), removed at the client's request.
 *     It was the only place the free session was EXPLAINED rather than merely
 *     linked: the AI myths, screen time, the careers question, the thinking
 *     framework, the live Q&A and the programme walkthrough. Filling the
 *     webinar is one of this page's stated jobs and four CTAs still point at
 *     it, but nothing now says what an hour of it actually contains — the ask
 *     is made without the offer. WEBINAR_VALUE survives in content/home.ts,
 *     unused, if that argument is ever wanted back.
 *   - Curriculum ("What the weeks actually look like"), removed at the client's
 *     request, in two steps. First the outcomes card under it went — "Six
 *     things, and none of them is a certificate of attendance" — which had been
 *     kept in the same section deliberately, the weeks answering "what happens"
 *     and the outcomes answering "so what". Then the roadmap itself. Between
 *     them they were the only syllabus on the page: the four weekly themes and
 *     the six things a child ends up holding. CURRICULUM and OUTCOMES both
 *     survive in content/home.ts, rendered by nothing.
 *   - Founder, removed at the client's request because the same section runs on
 *     /about. THE COMPONENT STAYS — app/(marketing)/about/page.tsx renders it.
 *     Worth knowing what this costs here specifically: ProofStats,
 *     StudentProjects and Testimonials all render nothing until real content is
 *     supplied, so Founder was the only human evidence the homepage actually
 *     showed. Until testimonials or student work arrive, the page asks a parent
 *     to book a session without ever showing them a person.
 *   - FaqPreview, removed at the client's request: the same questions are
 *     answered on the webinar landing page, which is where the traffic that
 *     asks them is going. THE COMPONENT STAYS — app/webinar/page.tsx still
 *     renders it, and /faq is unaffected.
 *     One cost, since it is not obvious: the homepage instance was the one
 *     emitting FAQPage structured data (`includeSchema` defaults true; the
 *     webinar page turns it off because that page is noindex). /faq has its own
 *     copy of that markup, so the site keeps it — but it is no longer on the
 *     highest-authority page, which is where these questions, searched almost
 *     verbatim by parents, had the best chance of a rich result.
 *   - Both PERSISTENT webinar CTAs, removed at the client's request: the header
 *     button, which is now gated to non-homepage routes in SiteHeader, and
 *     StickyCta, the phone-only bar pinned to the bottom of the viewport once
 *     the hero had scrolled past. THE STICKY BAR IS DELETED, not orphaned — this
 *     page was its only caller.
 *     What that changes, specifically: every webinar CTA left on the homepage is
 *     now a fixed point in the scroll rather than something that follows the
 *     reader. The hero's own button is the first, and after it there is nothing
 *     until Pricing, which is most of the page away — and on a phone that is a
 *     long way to travel with no visible way to act. Both are one-line reverts;
 *     the sticky bar is in git.
 *
 * Note what went with all of that, so the gaps are decisions and not surprises.
 * Comparison contrasts US against other academies, and Transformation was the
 * only block contrasting A CHILD before against after — item 7 of the homepage
 * improvement brief, and no longer made anywhere on the page. With Curriculum
 * and its outcomes card gone too, the page no longer says what is taught week
 * by week, nor what a child ends up holding. Journey describes the process from
 * enquiry to finished project; the portfolio, the presentation and the project
 * itself now appear only in passing, in one row of the Comparison table.
 *
 * That is the largest remaining gap. A parent comparing academies is looking
 * for a syllabus, and there is not one on this page any more.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export default function HomePage() {
  return (
    <>
      {/* ----------------------------------------------------------- The hero
          Two columns from lg: the copy on the left, the story film on the
          right (where the 3D boy used to stand). On a phone they stack, copy
          first, so the headline and CTA are still the first thing seen.

          `min-h` rather than `h`, because the stacked layout is taller than a
          small phone viewport and must be allowed to grow. */}
        <section className="relative flex min-h-[100svh] items-center bg-canvas-fallback">
          <Container size="wide" className="py-20 sm:py-24">
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-12 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] 2xl:gap-16">
              <div className="text-center lg:text-left">
                <p className="font-display text-xs font-semibold tracking-[0.22em] text-violet uppercase sm:text-sm">
                  AI Thinking Academy · Ages {SITE.ageRange.min}-
                  {SITE.ageRange.max}
                </p>

                {/* Smaller than --text-display, which is sized for a headline
                    spanning the full page. In a column it would wrap to six
                    lines and swamp the CTAs. */}
                {/* The floor is 2rem, NOT 2.35rem, and that is a bug fix.
                    "NEXT GENERATION" is `whitespace-nowrap` below, so it can
                    never wrap to escape a narrow screen — it can only run off
                    the edge. At 2.35rem on a 360px Android the phrase measured
                    345px inside a 320px column and the final N was clipped by
                    `overflow-x: clip` on body. 2rem matches the floor of
                    --text-h1 in globals.css, which carries the comment
                    "clamped so headings never overflow a 360px Android"; this
                    heading had simply opted out of it. The vw term and the
                    3.5rem ceiling are unchanged, so nothing above ~445px moves. */}
                <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.5rem)] text-ink">
                  AI Literacy for{" "}
                  {/* Capitalised with CSS, not by typing NEXT GENERATION into
                      the DOM. Screen readers pronounce short all-caps strings
                      as initialisms — "N-E-X-T" — and the text also stops
                      matching a search for "next generation". Styling gets the
                      look without either cost.

                      `whitespace-nowrap` because the line was breaking after
                      "NEXT", splitting the phrase across two lines; and
                      `tracking-normal` cancels the -0.02em on h1, which reads
                      as cramped once the letters are caps. */}
                  <span className="tracking-normal whitespace-nowrap uppercase">
                    next generation
                  </span>{" "}
                  <span className="text-brand-gradient">
                    Thinkers and Leaders
                  </span>
                </h1>

                {/* Capped near 50 characters a line. Left at max-w-2xl the
                    measure runs long enough to hurt readability at this size —
                    but too narrow and it stacks into five airy lines, which is
                    what made the block read as loose. `leading-[1.55]` for the
                    same reason: --text-lead is already large, and 1.625 on top
                    of it opens gaps the eye reads as unfinished. */}
                <p className="mx-auto mt-6 max-w-[36rem] text-[length:var(--text-lead)] leading-[1.55] text-slate lg:mx-0">
                  AI can already do the homework. It cannot do the thinking.
                  BrainLIT builds the one thing that stays valuable - a child
                  who can question, create and solve.
                </p>

                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                  <Button href="/webinar" variant="spark" size="lg">
                    Join the free webinar
                  </Button>
                  <Button href="/courses" variant="outline" size="lg">
                    Explore programs
                  </Button>
                </div>

                {/* Three separate facts, so three list items with drawn
                    separators — not one string with "·" typed into it. The
                    dividers are decorative and a screen reader skips them. */}
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm text-slate lg:justify-start">
                  {[
                    "Live online",
                    "Small batches",
                    `For parents in ${SITE.city} and across India`,
                  ].map((fact, i) => (
                    <li key={fact} className="flex items-center gap-3">
                      {/* Hidden below sm. The list wraps on a phone, and a
                          leading divider then arrives at the START of the new
                          line with nothing to its left — "| For parents in
                          Chennai…". The `gap-x-3` already separates the items
                          once they are on one line each. */}
                      {i > 0 && (
                        <span
                          aria-hidden="true"
                          className="hidden h-3.5 w-px bg-mist sm:block"
                        />
                      )}
                      {fact}
                    </li>
                  ))}
                </ul>
              </div>

              {/* The film, in the right half on desktop and under the copy on
                  a phone. See components/sections/StoryVideo.tsx.

                  Top-aligned with the HEADLINE, not centred on the column:
                  pt-9 is the eyebrow line (20px) plus its mt-4 gap (16px)
                  above the h1, so the film's top edge and the h1's cap line
                  sit on one line. Centring left it floating between rows and,
                  on short laptop screens, pushed its bottom off-screen. */}
              <StoryVideo className="lg:pt-9" />
            </div>
          </Container>
        </section>

      {/* ------------------------------------------------------ The philosophy
          Straight after the film, which ends on "The child is the master. AI
          is the tool." This is the same idea in the academy's own words, the
          line the film has been building toward.

          (Notes on its sizing referred to the old scroll cinematic and were
          removed with it; see git history before Dec 2026.) */}
      <section className="relative z-10 flex items-center sm:min-h-[60svh]">
        <Container size="narrow" className="py-10 text-center sm:py-16">
          <div className="relative">
            <div aria-hidden="true" className="text-scrim" />

            <Reveal className="relative">
              <p className="font-display text-sm font-medium tracking-[0.2em] text-violet uppercase">
                Our whole philosophy
              </p>
              <p className="mt-8 font-display text-[length:var(--text-h1)] leading-[1.1] font-semibold tracking-tight text-ink">
                We don&apos;t teach children to depend on AI. We teach them to{" "}
                <span className="text-brand-gradient">think</span>, so they can
                lead it.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* ── The families ──────────────────────────────────────────────────
          Straight after the philosophy line, which is the one place on the page
          where a claim has just been made and no evidence has followed it yet.
          It is also the only dark band on a light page, so it reads as a
          deliberate change of register rather than another white section.

          Third treatment of this slot: a static scatter, then a hinged CSS-3D
          ring, now a three.js drum. The first two are in git. The drum is the
          only one that is real 3D — which buys the edge-on pass and the depth
          fade for free, and costs a second WebGL context on a page whose hero
          already owns one. That trade was made deliberately; see the note in
          components/sections/TestimonialDrum.tsx. */}
      <TestimonialDrum />

      {/* ── The case ─────────────────────────────────────────────────────── */}
      <WhyNow />

      {/* Why Now goes straight into Comparison. A "Positioning" screen used to
          sit between them, saying "an AI Thinking Academy, not another coding
          academy" — which is what the philosophy screen says above it and what
          Comparison demonstrates in five rows immediately below. Removing the
          middle statement of three loses no argument and saves a screen. */}
      <Comparison />

      {/* ------------------------------------------------------------- Pillars */}
      <section className="relative z-10 bg-paper pb-16 sm:pb-20">
        <Container>
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="text-[length:var(--text-h2)] text-ink">
              Seven things we build
            </h2>
            <p className="mt-5 text-[0.975rem] leading-relaxed text-slate">
              Not subjects on a timetable. Habits of mind, practised until they
              stick.
            </p>
          </Reveal>

          <ul className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((pillar, i) => (
              <Reveal as="li" key={pillar.key} delay={i * 60} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl bg-mist/60 text-indigo"
                >
                  <PillarIcon pillar={pillar.key} className="size-[1.35rem]" />
                </span>
                <div>
                  <h3 className="text-[length:var(--text-h3)] text-ink">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-slate">
                    {pillar.blurb}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>

      {/* ── What actually happens ────────────────────────────────────────── */}
      {/* Journey carries the process on its own. HowItWorks sat here and its
          four steps were a strict subset of Journey's eight stages; Curriculum
          sat here too and is also gone. */}
      <Journey />

      {/* ── Proof ───────────────────────────────────────────────────────── */}
      {/* Gallery sits at the FRONT of this block, before the numbers and the
          quotes. Everything after it is a claim a parent has to take on trust;
          a photograph of the room is the one piece of evidence here they can
          check with their own eyes, so it earns the position and it makes the
          claims behind it easier to believe.

          It renders nothing until real photographs exist — see the note on
          GALLERY in content/home.ts, and the DPDP consent rule that applies to
          any frame a child is recognisable in. */}
      <Gallery />
      <ThinkingDemo />
      <ProofStats />
      <StudentProjects />
      <Testimonials />

      {/* ── The offer ───────────────────────────────────────────────────── */}
      <Pricing />

      {/* ── Reasons to stay in touch ────────────────────────────────────── */}
      <Community />

      {/* ── Close ───────────────────────────────────────────────────────── */}
      <FinalCta />
    </>
  );
}
