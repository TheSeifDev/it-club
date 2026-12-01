import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "object",
  "embed",
  "[contenteditable=true]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

type DialogElementRef = RefObject<HTMLElement | null>;

type DialogFocusOptions = {
  active: boolean;
  containerRef: DialogElementRef;
  initialFocusRef?: DialogElementRef;
};

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.hasAttribute("hidden") || element.getAttribute("aria-hidden") === "true") return false;
    return element.getClientRects().length > 0;
  });
}

function focusFirst(container: HTMLElement, initialFocusRef?: DialogElementRef): void {
  const initial = initialFocusRef?.current;
  if (initial && !initial.hasAttribute("disabled")) {
    initial.focus();
    return;
  }
  const first = focusableElements(container)[0];
  if (first) {
    first.focus();
    return;
  }
  container.tabIndex = -1;
  container.focus();
}

function setBackgroundInert(container: HTMLElement): () => void {
  const changed = new Map<HTMLElement, { inert: boolean; attribute: string | null }>();
  let current: HTMLElement | null = container;

  while (current?.parentElement) {
    const parentEl: HTMLElement = current.parentElement;
    for (const sibling of Array.from(parentEl.children)) {
      if (!(sibling instanceof HTMLElement) || sibling === current || changed.has(sibling)) continue;
      changed.set(sibling, {
        inert: (sibling as HTMLElement & { inert: boolean }).inert,
        attribute: sibling.getAttribute("inert"),
      });
      (sibling as HTMLElement & { inert: boolean }).inert = true;
      sibling.setAttribute("inert", "");
    }
    if (parentEl === document.body) break;
    current = parentEl;
  }

  return () => {
    for (const [element, previous] of changed) {
      (element as HTMLElement & { inert: boolean }).inert = previous.inert;
      if (previous.attribute === null) element.removeAttribute("inert");
      else element.setAttribute("inert", previous.attribute);
    }
  };
}

export function useAdminDialogFocus({ active, containerRef, initialFocusRef }: DialogFocusOptions): void {
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      openerRef.current?.focus();
      openerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const restoreBackground = setBackgroundInert(container);
    const focusInside = () => {
      if (!container.contains(document.activeElement)) focusFirst(container, initialFocusRef);
    };
    const handleFocusIn = (event: FocusEvent) => {
      if (!container.contains(event.target as Node)) focusInside();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = focusableElements(container);
      if (focusable.length === 0) {
        event.preventDefault();
        focusFirst(container, initialFocusRef);
        return;
      }
      const currentIndex = focusable.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && (currentIndex <= 0 || currentIndex === -1)) {
        event.preventDefault();
        focusable[focusable.length - 1].focus();
      } else if (!event.shiftKey && (currentIndex === focusable.length - 1 || currentIndex === -1)) {
        event.preventDefault();
        focusable[0].focus();
      }
    };

    document.addEventListener("focusin", handleFocusIn);
    container.addEventListener("keydown", handleKeyDown);
    if (!container.contains(document.activeElement)) focusFirst(container, initialFocusRef);

    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      container.removeEventListener("keydown", handleKeyDown);
      restoreBackground();
    };
  }, [active, containerRef, initialFocusRef]);
}
