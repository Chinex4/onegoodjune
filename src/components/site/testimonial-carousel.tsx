"use client";
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { label, title as titleStyle } from "./primitives";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/content/fiction-course";

const INTERVAL = 8000;
// "**bold**" runs from the client's copy become quiet highlights.
function Emphasis({ text }: { text: string }) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <strong
        key={i}
        className="bg-[linear-gradient(transparent_62%,color-mix(in_oklab,var(--color-sunshine)_45%,transparent)_62%)] font-semibold text-ink"
      >
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
const reducedQuery = "(prefers-reduced-motion: reduce)";
const onMotionChange = (callback: () => void) => {
  const query = window.matchMedia(reducedQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};
const onVisibilityChange = (callback: () => void) => {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
};
const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

// A swipeable row that advances on its own every few seconds. It stops while a
// reader hovers, focuses or swipes, when the tab is hidden, and by default for
// anyone who prefers reduced motion; the pause button stops it for good.
export function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Before hydration, and for reduced motion, nothing moves on its own.
  const reduced = useSyncExternalStore(
    onMotionChange,
    () => window.matchMedia(reducedQuery).matches,
    () => true,
  );
  const hidden = useSyncExternalStore(
    onVisibilityChange,
    () => document.hidden,
    () => false,
  );
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);
  const [held, setHeld] = useState(false);
  const stopped = choice ? choice === "pause" : reduced;
  const running = !stopped && !held && !hidden;

  const cards = () =>
    Array.from(track.current?.children ?? []) as HTMLElement[];
  const atEnd = (el: HTMLDivElement) =>
    el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;

  const go = useCallback((target: number) => {
    const el = track.current;
    if (!el) return;
    const list = Array.from(el.children) as HTMLElement[];
    const next = (target + list.length) % list.length;
    el.scrollTo({
      left: list[next].offsetLeft - list[0].offsetLeft,
      behavior: "smooth",
    });
  }, []);

  // The visible card follows the scroll position, however it was moved.
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const list = cards();
    if (atEnd(el)) return setIndex(list.length - 1);
    const left = el.scrollLeft + list[0].offsetLeft;
    let nearest = 0;
    list.forEach((card, i) => {
      if (
        Math.abs(card.offsetLeft - left) <
        Math.abs(list[nearest].offsetLeft - left)
      )
        nearest = i;
    });
    setIndex(nearest);
  };

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      const el = track.current;
      go(el && atEnd(el) ? 0 : index + 1);
    }, INTERVAL);
    return () => clearTimeout(timer);
  }, [running, index, go]);

  const step = (delta: number) => {
    const el = track.current;
    if (!el) return;
    if (delta > 0 && atEnd(el)) return go(0);
    if (delta < 0 && index === 0)
      return el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    go(index + delta);
  };

  const control =
    "grid size-11 place-items-center border border-ink/20 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Testimonials"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p
          className="font-sans text-sm tabular-nums text-ink/70"
          aria-live={running ? "off" : "polite"}
        >
          <span className="font-semibold text-ink">
            {String(index + 1).padStart(2, "0")}
          </span>{" "}
          / {String(items.length).padStart(2, "0")}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setChoice(stopped ? "play" : "pause")}
            aria-label={stopped ? "Play testimonials" : "Pause testimonials"}
            className={control}
          >
            {stopped ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous testimonial"
            className={control}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next testimonial"
            className={control}
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </div>

      {/* Progress: each segment is a testimonial; the active one fills while it
          plays. */}
      <div className="mt-5 flex gap-1.5">
        {items.map((item, i) => (
          <button
            key={item.name}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show testimonial ${i + 1}: ${item.name}`}
            aria-current={i === index ? "true" : undefined}
            className="group flex h-6 flex-1 items-center"
          >
            <span className="relative block h-[3px] w-full overflow-hidden bg-ink/15 transition-colors group-hover:bg-ink/30">
              <span
                key={i === index ? `active-${index}` : undefined}
                className={cn(
                  "absolute inset-y-0 left-0 bg-ink",
                  i < index && "w-full",
                  i > index && "w-0",
                  i === index &&
                    (running
                      ? "w-full origin-left animate-[testimonial-progress_8s_linear]"
                      : "w-full"),
                )}
              />
            </span>
          </button>
        ))}
      </div>

      <div
        ref={track}
        onScroll={onScroll}
        // A swipe means the reader has taken over: stop advancing.
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") setChoice("pause");
        }}
        className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:gap-5 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <figure
            key={item.name}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}: ${item.name}`}
            className="flex w-[86%] shrink-0 snap-start flex-col bg-paper p-7 sm:w-[68%] sm:p-9 lg:w-[calc((100%-1.25rem)/2)] lg:p-10"
          >
            <span
              aria-hidden="true"
              className="font-heading text-[4.5rem] leading-[0.55] text-sunshine"
            >
              “
            </span>
            <h3 className={cn(titleStyle, "mt-5")}>{item.title}</h3>
            <blockquote className="mt-5 space-y-4 font-serif text-[1.0625rem] leading-[1.6] text-ink/85 md:text-lg">
              {item.paragraphs.map((p) => (
                <p key={p}>
                  <Emphasis text={p} />
                </p>
              ))}
            </blockquote>
            <figcaption className="mt-auto flex items-center gap-3.5 pt-9">
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center bg-ink font-sans text-[0.8125rem] font-semibold tracking-[0.04em] text-sunshine"
              >
                {initials(item.name)}
              </span>
              <span>
                <span className="block font-sans text-sm font-semibold text-ink">
                  {item.name}
                </span>
                <span className={cn(label, "mt-0.5 block text-[0.625rem] text-ink/55")}>
                  Student of Coach Esther
                </span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
