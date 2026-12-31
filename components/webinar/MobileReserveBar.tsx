"use client";

import { useEffect, useState } from "react";

type Props = {
  /** Button text, e.g. "Reserve my free seat". */
  label: string;
  /** Short date line shown beside the button, or null when nothing is scheduled. */
  when: string | null;
  /** id of the top-of-page reserve button; the bar stays away while it is in view. */
  topCtaId: string;
  /** id of the registration section; the bar stays away while it is in view. */
  formId: string;
};

/**
 * Phones only. On a phone the registration form sits below the testimonial,
 * the headline and the body copy, a long way from wherever the parent is
 * reading. This bar keeps one tap to the form in reach.
 *
 * It appears only once the top reserve button has scrolled out of view, and it
 * gets out of the way whenever the form itself is on screen, so the two never
 * compete with the thing they point at.
 */
export function MobileReserveBar({ label, when, topCtaId, formId }: Props) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const top = document.getElementById(topCtaId);
    const form = document.getElementById(formId);
    if (!top || !form) return;

    let topVisible = true;
    let topAbove = false;
    let formVisible = false;

    const update = () => setShow(!topVisible && topAbove && !formVisible);

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === top) {
          topVisible = entry.isIntersecting;
          topAbove = entry.boundingClientRect.bottom < 0;
        } else if (entry.target === form) {
          formVisible = entry.isIntersecting;
        }
      }
      update();
    });

    observer.observe(top);
    observer.observe(form);
    return () => observer.disconnect();
  }, [topCtaId, formId]);

  return (
    <div
      aria-hidden={!show}
      inert={!show}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur transition-transform duration-300 [transition-timing-function:var(--ease-out-expo)] motion-reduce:transition-none lg:hidden ${
        show ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        {when && (
          <p className="min-w-0 flex-1 text-xs leading-snug text-slate max-[22.5rem]:hidden">
            <span className="block truncate font-semibold tracking-wide text-violet uppercase">
              Next live demo
            </span>
            <span className="block truncate font-display text-sm font-semibold text-ink">
              {when}
            </span>
          </p>
        )}
        <a
          href={`#${formId}`}
          className={`inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-full bg-spark px-5 font-display text-sm font-semibold text-ink shadow-sm active:scale-[0.98] ${
            when ? "max-[22.5rem]:flex-1" : "flex-1"
          }`}
        >
          {label}
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </div>
  );
}
