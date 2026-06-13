/**
 * Coachmark — a custom spotlight overlay + contextual tooltip.
 *
 * WHY CUSTOM (not react-joyride / Shepherd / Intro.js): the tutorial GATES real
 * game input (the learner performs the actual action; there is no "Next" button
 * driving the tour), and it must reposition tooltips intelligently inside a
 * mobile browser's dynamic viewport. Tour libraries are built around a
 * click-Next model and ship opinionated default styling we'd have to fully
 * override; bending them to gate engine input + behave under `visualViewport`
 * is more work and more bundle than this focused component. Zero new deps.
 *
 * Mobile-first behaviours implemented here:
 *  - Positions the tooltip relative to the spotlit element, then FLIPS
 *    (below->above) and CLAMPS to the visible viewport so it never overflows or
 *    covers its target. Falls back to a centered sheet when the target is tall
 *    or space is tight (typical on 360px phones).
 *  - Uses `visualViewport` so the overlay tracks the *visible* area when mobile
 *    browser chrome / on-screen keyboards change it (avoids the 100vh trap).
 *  - Scrolls the target into view before measuring.
 *  - Focus trap + ESC + ARIA (role="dialog"); respects prefers-reduced-motion.
 *  - The spotlight ring is pointer-events:none so the real, highlighted control
 *    underneath stays tappable; the dimmed area swallows taps (with a nudge).
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface CoachmarkProps {
  /** CSS selector or element for the control to spotlight. Null = centered. */
  targetSelector: string | null;
  title: string;
  body: string;
  /** Primary CTA label (e.g. "Next", "Got it"). Hidden when null. */
  primaryLabel: string | null;
  onPrimary: () => void;
  /** Step x of y, already localized. */
  progressLabel: string;
  stepIndex: number;
  totalSteps: number;
  exitLabel: string;
  onExit: () => void;
  skipLabel: string;
  onSkip: () => void;
  /** A transient nudge message shown when the learner does the wrong thing. */
  nudge: string | null;
  /** Recompute trigger — bump when the underlying game state changes. */
  watch: unknown;
  /** Hint text under the body (e.g. "Tap the highlighted tile"). */
  actionHint: string | null;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8; // spotlight padding around the target
const GAP = 12; // gap between target and tooltip
const MARGIN = 12; // min margin from viewport edges

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function Coachmark(props: CoachmarkProps) {
  const {
    targetSelector,
    title,
    body,
    primaryLabel,
    onPrimary,
    progressLabel,
    stepIndex,
    totalSteps,
    exitLabel,
    onExit,
    skipLabel,
    onSkip,
    nudge,
    watch,
    actionHint,
  } = props;

  const [rect, setRect] = useState<Rect | null>(null);
  // top/left are the card's TOP-LEFT corner in viewport coords (no CSS transform
  // is used for positioning — an entrance animation that sets `transform` would
  // otherwise clobber a translate-based centering).
  const [tip, setTip] = useState<{ top: number; left: number; width: number } | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const reduced = prefersReducedMotion();

  // Measure the target + compute tooltip placement.
  const measure = useCallback(() => {
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth;
    const vh = vv?.height ?? window.innerHeight;
    const offsetTop = vv?.offsetTop ?? 0;
    const offsetLeft = vv?.offsetLeft ?? 0;

    const el = targetSelector
      ? (document.querySelector(targetSelector) as HTMLElement | null)
      : null;

    if (!el) {
      setRect(null);
      // Centered sheet (top-left corner math, no transform).
      const width = Math.min(vw - MARGIN * 2, 380);
      const h = tipRef.current?.offsetHeight ?? 220;
      setTip({
        top: offsetTop + Math.max(MARGIN, (vh - h) / 2),
        left: offsetLeft + (vw - width) / 2,
        width,
      });
      return;
    }

    const r = el.getBoundingClientRect();
    const target: Rect = {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    };
    setRect(target);

    const tipEl = tipRef.current;
    const tipW = Math.min(vw - MARGIN * 2, 380);
    const tipH = tipEl?.offsetHeight ?? 220;

    // Prefer below the target; flip above if it would overflow; else pin to the
    // side with the most room (clamped so it never overflows or covers target).
    const spaceBelow = offsetTop + vh - r.bottom;
    const spaceAbove = r.top - offsetTop;

    let top: number;
    if (spaceBelow >= tipH + GAP + MARGIN) {
      top = r.bottom + GAP;
    } else if (spaceAbove >= tipH + GAP + MARGIN) {
      top = r.top - tipH - GAP;
    } else if (spaceBelow >= spaceAbove) {
      top = Math.min(r.bottom + GAP, offsetTop + vh - tipH - MARGIN);
    } else {
      top = Math.max(r.top - tipH - GAP, offsetTop + MARGIN);
    }

    // Horizontal: center on target, then clamp to viewport.
    let left = r.left + r.width / 2 - tipW / 2;
    left = Math.max(offsetLeft + MARGIN, Math.min(left, offsetLeft + vw - tipW - MARGIN));

    // Final vertical clamp.
    top = Math.max(offsetTop + MARGIN, Math.min(top, offsetTop + vh - tipH - MARGIN));

    setTip({ top, left, width: tipW });
  }, [targetSelector]);

  // Scroll the target into view, then measure (twice: once for tip height).
  useLayoutEffect(() => {
    const el = targetSelector
      ? (document.querySelector(targetSelector) as HTMLElement | null)
      : null;
    if (el) {
      el.scrollIntoView({
        block: 'center',
        inline: 'center',
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
    measure();
    const id = window.requestAnimationFrame(measure);
    const id2 = window.setTimeout(measure, reduced ? 0 : 260);
    return () => {
      window.cancelAnimationFrame(id);
      window.clearTimeout(id2);
    };
  }, [targetSelector, measure, watch, reduced]);

  // Reposition on resize / scroll / visualViewport changes.
  useEffect(() => {
    const onChange = () => measure();
    window.addEventListener('resize', onChange);
    window.addEventListener('scroll', onChange, true);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', onChange);
    vv?.addEventListener('scroll', onChange);
    return () => {
      window.removeEventListener('resize', onChange);
      window.removeEventListener('scroll', onChange, true);
      vv?.removeEventListener('resize', onChange);
      vv?.removeEventListener('scroll', onChange);
    };
  }, [measure]);

  // Focus management + ESC + focus trap.
  useEffect(() => {
    primaryRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
        return;
      }
      if (e.key === 'Tab') {
        const root = tipRef.current;
        if (!root) return;
        const focusables = root.querySelectorAll<HTMLElement>(
          'button, [href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onExit, stepIndex]);

  return (
    <div
      className="fixed inset-0 z-[60]"
      // Track the visible viewport height on mobile (dynamic viewport unit).
      style={{ height: '100dvh' }}
      aria-live="polite"
    >
      {/* Dimmer with a spotlight cutout via SVG mask. Pointer events on the dim
          area are swallowed (the learner taps the real control, not the dimmer);
          the cutout area is left clickable by an inset hole below. */}
      <Dimmer rect={rect} reduced={reduced} />

      {/* The bright ring around the target — purely decorative, never blocks. */}
      {rect && (
        <div
          aria-hidden
          className={[
            'pointer-events-none fixed rounded-xl ring-2 ring-brass-400',
            reduced ? '' : 'transition-all duration-300 ease-out',
            'shadow-[0_0_0_3px_rgba(201,162,76,0.25),0_0_28px_6px_rgba(201,162,76,0.18)]',
          ].join(' ')}
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
          }}
        />
      )}

      {/* Tooltip card. */}
      {tip && (
        <div
          ref={tipRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby="coach-title"
          aria-describedby="coach-body"
          className={[
            'panel fixed p-4 sm:p-5',
            // Opacity-only entrance: a transform-based animation would clobber
            // the JS-computed top/left positioning.
            reduced ? '' : 'animate-coach-in',
          ].join(' ')}
          style={{
            top: tip.top,
            left: tip.left,
            width: tip.width,
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="label-eyebrow">{progressLabel}</span>
            <button
              type="button"
              onClick={onExit}
              className="-mr-1 grid h-9 w-9 place-items-center rounded-full text-bone-300/70 hover:bg-bone-100/10 hover:text-bone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400"
              aria-label={exitLabel}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Progress dots. */}
          <div className="mb-3 flex gap-1" aria-hidden>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span
                key={i}
                className={[
                  'h-1 flex-1 rounded-full transition-colors',
                  i <= stepIndex ? 'bg-brass-500' : 'bg-bone-300/15',
                ].join(' ')}
              />
            ))}
          </div>

          <h2 id="coach-title" className="font-display text-xl leading-snug text-bone-50">
            {title}
          </h2>
          <p id="coach-body" className="mt-1.5 text-sm leading-relaxed text-bone-200/85">
            {body}
          </p>

          {actionHint && (
            <p className="mt-3 flex items-center gap-2 rounded-lg bg-brass-500/10 px-3 py-2 text-sm font-medium text-brass-300">
              <span aria-hidden className={reduced ? '' : 'animate-glow-pulse'}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M8 2v9M4 7l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {actionHint}
            </p>
          )}

          {nudge && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-cinnabar/20 px-3 py-2 text-sm text-bone-100"
            >
              {nudge}
            </p>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onSkip}
              className="rounded-full px-2 py-2 text-xs text-bone-300/60 underline-offset-2 hover:text-bone-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone-300/40"
            >
              {skipLabel}
            </button>
            {primaryLabel && (
              <button
                ref={primaryRef}
                type="button"
                onClick={onPrimary}
                className="btn-primary min-h-[44px] text-sm"
              >
                {primaryLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Full-screen dimmer that leaves a transparent hole over the spotlight target.
 * Implemented with four panels around the hole so each panel can swallow taps
 * (and the hole stays interactive). When there's no target, dims everything.
 */
function Dimmer({ rect, reduced }: { rect: Rect | null; reduced: boolean }) {
  const dim = [
    'fixed bg-lacquer-900/70 backdrop-blur-[1px]',
    reduced ? '' : 'transition-all duration-300 ease-out',
  ].join(' ');

  if (!rect) {
    return <div className={`${dim} inset-0`} aria-hidden onClick={(e) => e.stopPropagation()} />;
  }

  const top = Math.max(0, rect.top - PAD);
  const left = Math.max(0, rect.left - PAD);
  const right = rect.left + rect.width + PAD;
  const bottom = rect.top + rect.height + PAD;

  // Four bands: top, bottom, left-of-hole, right-of-hole.
  return (
    <div aria-hidden>
      <div className={`${dim} inset-x-0 top-0`} style={{ height: top }} />
      <div className={`${dim} inset-x-0 bottom-0`} style={{ top: bottom }} />
      <div className={dim} style={{ top, height: bottom - top, left: 0, width: left }} />
      <div className={dim} style={{ top, height: bottom - top, left: right, right: 0 }} />
    </div>
  );
}
