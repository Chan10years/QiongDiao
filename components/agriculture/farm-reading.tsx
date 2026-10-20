"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Sprout, Sun } from "lucide-react";
import { farmStories, storySources, type StoryOrigin } from "@/src/domain/agriculture/stories";
import type { FarmExperience } from "@/src/domain/agriculture/presets";
import "./farm-reading.css";
import "./farm-interaction.css";

const ReadingContext = createContext<(() => void) | null>(null);

function moveTo(element: HTMLElement | null) {
  if (!element) return;
  element.focus({ preventScroll: true });
  element.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

export function FarmReadingLink() {
  const open = useContext(ReadingContext);
  if (!open) return null;
  return (
    <a
      className="farm-reading-link"
      href="#farm-reading-heading"
      onClick={(event) => {
        event.preventDefault();
        open();
      }}
    >
      <Sprout className="farm-reading-leaf" aria-hidden="true" />
      了解这一幕 <span aria-hidden="true">↓</span>
    </a>
  );
}

export function FarmStoryLayout({
  preset,
  index,
  children,
}: {
  preset: FarmExperience;
  index: number;
  children: ReactNode;
}) {
  const [choice, setChoice] = useState<{ scene: number; article: number } | null>(null);
  const [readingVisible, setReadingVisible] = useState(false);
  const sceneTop = useRef<HTMLDivElement>(null);
  const reading = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const origin = preset.id as StoryOrigin;
  const stories = farmStories[origin];
  // A scene change resets only the reading selection; completion must not remount the live artboard.
  if (choice && choice.scene !== index) setChoice(null);
  const selected = choice?.scene === index ? choice.article : index;
  const story = stories[selected];
  useEffect(() => {
    if (!reading.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setReadingVisible(entry.isIntersecting),
      { rootMargin: "0px 0px -80px 0px" },
    );
    observer.observe(reading.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    sceneTop.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [index]);
  useEffect(() => {
    const scene = sceneTop.current;
    if (!scene) return;
    let dragging = false;
    // SVG groups do not consistently honor touch-action. Cancel native panning only
    // for a gesture that starts on an interactive object, leaving scenery scrollable.
    const start = (event: TouchEvent) => {
      dragging =
        event.touches.length === 1 &&
        event.target instanceof Element &&
        !!event.target.closest(
          ".tea-pickable, .tea-kettle, .coffee-object, .origin-object:not(.origin-peel), .pandan-object",
        );
      if (dragging && event.cancelable) event.preventDefault();
    };
    const move = (event: TouchEvent) => {
      if (dragging && event.cancelable) event.preventDefault();
    };
    const end = () => {
      dragging = false;
    };
    scene.addEventListener("touchstart", start, { passive: false });
    scene.addEventListener("touchmove", move, { passive: false });
    scene.addEventListener("touchend", end);
    scene.addEventListener("touchcancel", end);
    return () => {
      scene.removeEventListener("touchstart", start);
      scene.removeEventListener("touchmove", move);
      scene.removeEventListener("touchend", end);
      scene.removeEventListener("touchcancel", end);
    };
  }, []);
  function openCurrent() {
    setChoice(null);
    requestAnimationFrame(() => moveTo(heading.current));
  }
  return (
    <ReadingContext.Provider value={openCurrent}>
      <div className="farm-story-layout" data-story-origin={origin}>
        <div id="farm-scene-top" ref={sceneTop} tabIndex={-1}>
          {children}
        </div>
        <div
          className="farm-reading-cue"
          data-visible={!readingVisible}
          aria-hidden={readingVisible}
          inert={readingVisible}
        >
          <FarmReadingLink />
        </div>
        <section ref={reading} className="farm-reading" aria-label="农事与文化详细讲解">
          <nav className="farm-reading-chapters" aria-label="讲解章节">
            {stories.slice(0, index + 1).map((item, chapter) => (
              <button
                key={item.title}
                aria-current={selected === chapter ? "true" : undefined}
                onClick={() => {
                  setChoice({ scene: index, article: chapter });
                  requestAnimationFrame(() => moveTo(heading.current));
                }}
              >
                <span>{String(chapter + 1).padStart(2, "0")}</span>
                {preset.steps[chapter].name}
                {chapter === index && <small>本幕</small>}
              </button>
            ))}
          </nav>
          <article data-reading-scene={selected}>
            <header className="farm-reading-header">
              <p className="farm-reading-eyebrow">
                农园小课堂 <span aria-hidden="true">·</span> {preset.place}
              </p>
              <p className="farm-reading-number" aria-hidden="true">
                第 {String(selected + 1).padStart(2, "0")} 幕
              </p>
              <h2 ref={heading} id="farm-reading-heading" tabIndex={-1}>
                {story.title}
              </h2>
              <p className="farm-reading-intro">{story.intro}</p>
            </header>
            <figure className="farm-reading-figure">
              <div className="farm-reading-art">
                {/* Existing transparent illustrations are decorative; the caption carries their meaning. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={story.image} alt="" width={140} height={140} loading="lazy" />
              </div>
              <figcaption>{story.caption}</figcaption>
            </figure>
            <section className="farm-reading-prose" aria-labelledby="farm-reading-farming">
              <h3 id="farm-reading-farming">
                <Sprout aria-hidden="true" /> 读懂农事
              </h3>
              {story.farming.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
            <section
              className="farm-reading-prose farm-reading-culture"
              aria-labelledby="farm-reading-culture"
            >
              <h3 id="farm-reading-culture">
                <Sun aria-hidden="true" /> 走近风土
              </h3>
              {story.culture.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
            <footer className="farm-reading-footer">
              <details>
                <summary>文字参考与来源</summary>
                {storySources[origin].map((source) => (
                  <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                    {source.title} ↗
                  </a>
                ))}
              </details>
              <a
                className="farm-reading-return"
                href="#farm-scene-top"
                onClick={(event) => {
                  event.preventDefault();
                  moveTo(sceneTop.current);
                }}
              >
                返回本幕互动 ↑
              </a>
            </footer>
          </article>
        </section>
      </div>
    </ReadingContext.Provider>
  );
}
