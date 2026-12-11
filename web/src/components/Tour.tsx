/**
 * "Getting started" tours: a sequence of short explanations, each pointing at a part of the page
 * (an element with ``data-tour="<target>"``). Steps without a target, or whose target is not visible
 * (e.g. the sidebar on a phone), are shown in the middle of the window.
 *
 * Every tour starts by itself the first time its page is opened (after the cookie notice was
 * acknowledged) and can be started again from the "Getting started" buttons.
 */
import { Button, Group, Paper, Progress, Text, Title, CloseButton } from "@mantine/core";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { create } from "zustand";
import { COOKIE_NOTICE_CLOSED, COOKIE_NOTICE_KEY } from "./CookieNotice";
import { storageGet, storageSet } from "../state/settings";

export interface TourStep {
  /** value of the ``data-tour`` attribute of the element to point at; none = centred */
  target?: string;
  title: string;
  body: string;
  /** preferred side for the card (default: below, then above, right, left) */
  placement?: Side;
}

type Side = "bottom" | "top" | "right" | "left";

export const TOURS_SEEN_KEY = "bsdd-tours-seen";

export const tourSeen = (id: string) => storageGet<string[]>(TOURS_SEEN_KEY, []).includes(id);
function markSeen(id: string) {
  const seen = storageGet<string[]>(TOURS_SEEN_KEY, []);
  if (!seen.includes(id)) storageSet(TOURS_SEEN_KEY, [...seen, id]);
}

interface TourState {
  id: string | null;
  steps: TourStep[];
  index: number;
  start: (id: string, steps: TourStep[]) => void;
  go: (index: number) => void;
  stop: () => void;
}

export const useTour = create<TourState>((set, get) => ({
  id: null,
  steps: [],
  index: 0,
  start: (id, steps) => set({ id, steps, index: 0 }),
  go: (index) => set({ index: Math.max(0, Math.min(index, get().steps.length - 1)) }),
  stop: () => {
    const { id } = get();
    if (id) markSeen(id);
    set({ id: null, steps: [], index: 0 });
  },
}));

/** Start the tour by itself the first time (once the cookie notice is out of the way). */
export function useAutoTour(id: string, steps: () => TourStep[], enabled = true) {
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  useEffect(() => {
    if (!enabled || tourSeen(id)) return;
    let timer: number | undefined;
    const begin = () => {
      timer = window.setTimeout(() => {
        if (!tourSeen(id) && !useTour.getState().id) useTour.getState().start(id, stepsRef.current());
      }, 500); // let the page settle (layout, fonts)
    };
    if (storageGet(COOKIE_NOTICE_KEY, false)) begin();
    else window.addEventListener(COOKIE_NOTICE_CLOSED, begin, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(COOKIE_NOTICE_CLOSED, begin);
    };
  }, [id, enabled]);
}

const PAD = 6; // space around the highlighted element
const GAP = 12; // between highlight and card
const MARGIN = 16; // to the window edge

type Rect = { top: number; left: number; width: number; height: number };

/** The element of a step if it is shown – not hidden and not moved out of the window
 *  sideways (like the sidebar on a phone). */
function targetElement(target?: string): HTMLElement | null {
  if (!target) return null;
  return (
    [...document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)].find((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= window.innerWidth && getComputedStyle(e).visibility !== "hidden";
    }) ?? null
  );
}

function visibleRect(target?: string): Rect | null {
  const el = targetElement(target);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= window.innerHeight) return null;
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD };
}

/** Card position next to the highlight: the preferred side, else below, above, right or left –
 *  whichever fits first. */
function place(rect: Rect | null, card: { width: number; height: number }, prefer?: Side) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clampX = (x: number) => Math.max(MARGIN, Math.min(x, vw - card.width - MARGIN));
  const clampY = (y: number) => Math.max(MARGIN, Math.min(y, vh - card.height - MARGIN));
  if (!rect) return { top: (vh - card.height) / 2, left: (vw - card.width) / 2 };
  const cx = rect.left + rect.width / 2 - card.width / 2;
  const cy = rect.top + rect.height / 2 - card.height / 2;
  const sides: Record<Side, () => { top: number; left: number } | null> = {
    bottom: () => (rect.top + rect.height + GAP + card.height + MARGIN <= vh ? { top: rect.top + rect.height + GAP, left: clampX(cx) } : null),
    top: () => (rect.top - GAP - card.height >= MARGIN ? { top: rect.top - GAP - card.height, left: clampX(cx) } : null),
    right: () => (rect.left + rect.width + GAP + card.width + MARGIN <= vw ? { top: clampY(cy), left: rect.left + rect.width + GAP } : null),
    left: () => (rect.left - GAP - card.width >= MARGIN ? { top: clampY(cy), left: rect.left - GAP - card.width } : null),
  };
  const order: Side[] = ["bottom", "top", "right", "left"];
  for (const side of prefer ? [prefer, ...order] : order) {
    const p = sides[side]();
    if (p) return p;
  }
  return { top: vh - card.height - MARGIN, left: clampX(cx) }; // large element: card at the bottom
}

/** Renders the running tour (mount once, at the root). */
export function TourHost() {
  const { t } = useTranslation();
  const { id, steps, index, go, stop } = useTour();
  const step = id ? steps[index] : undefined;
  const [rect, setRect] = useState<Rect | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const last = index === steps.length - 1;

  const measure = useCallback(() => {
    if (!step) return;
    const r = visibleRect(step.target);
    setRect(r);
    const el = card.current;
    if (el) setPos(place(r, { width: el.offsetWidth, height: el.offsetHeight }, step.placement));
  }, [step]);

  // bring the element into view, then measure; follow scrolling and resizing
  useLayoutEffect(() => {
    if (!step) return;
    setPos(null);
    const el = targetElement(step.target);
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    measure();
    const again = () => measure();
    const raf = requestAnimationFrame(again);
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, true);
    const ro = new ResizeObserver(again);
    if (el) ro.observe(el);
    if (card.current) ro.observe(card.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", again);
      window.removeEventListener("scroll", again, true);
      ro.disconnect();
    };
  }, [step, measure]);

  useEffect(() => {
    if (!step) return;
    card.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
      else if (e.key === "ArrowRight") (last ? stop() : go(index + 1));
      else if (e.key === "ArrowLeft") go(index - 1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", key, true); // before the app's own shortcuts
    return () => window.removeEventListener("keydown", key, true);
  }, [step, index, last, go, stop]);

  if (!step) return null;
  return createPortal(
    <div className="tour-root">
      {/* blocks the page while the tour runs; the highlight shows through */}
      <div className="tour-backdrop" onClick={(e) => e.stopPropagation()} />
      {rect ? (
        <div className="tour-spotlight" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
      ) : (
        <div className="tour-dim" />
      )}
      <Paper
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        tabIndex={-1}
        shadow="xl"
        withBorder
        p="md"
        style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
      >
        <Group justify="space-between" wrap="nowrap" align="flex-start" mb={6}>
          <Title order={5} id="tour-title">{step.title}</Title>
          <CloseButton size="sm" onClick={stop} aria-label={t("Close tour")} />
        </Group>
        <Text size="sm" style={{ whiteSpace: "pre-line" }}>{step.body}</Text>
        <Progress value={((index + 1) / steps.length) * 100} size="xs" mt="md" aria-hidden />
        <Group justify="space-between" mt="sm" wrap="nowrap">
          <Text size="xs" c="dimmed">{t("{{n}} of {{total}}", { n: index + 1, total: steps.length })}</Text>
          <Group gap="xs" wrap="nowrap">
            {index === 0 ? (
              <Button size="xs" variant="subtle" color="gray" onClick={stop}>{t("Skip tour")}</Button>
            ) : (
              <Button size="xs" variant="default" onClick={() => go(index - 1)}>{t("Back")}</Button>
            )}
            <Button size="xs" onClick={() => (last ? stop() : go(index + 1))}>{last ? t("Done") : t("Next")}</Button>
          </Group>
        </Group>
      </Paper>
    </div>,
    document.body,
  );
}
