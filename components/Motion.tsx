"use client";

import { useEffect } from "react";

/** Reveals elements marked data-fx="up" or data-fx="stagger" as they scroll into view. */
export function Motion() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-fx]"));
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    for (const el of els) {
      el.classList.add(el.dataset.fx === "stagger" ? "fx-stagger" : "fx");
      io.observe(el);
    }
    return () => io.disconnect();
  }, []);
  return null;
}
