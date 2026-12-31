"use client";

import { useSyncExternalStore } from "react";

// Shared "the loading screen is out of the way" signal, so entrances start when visitors can see them.
let done = false;
const listeners = new Set<() => void>();

export function finishIntro() {
  if (done) return;
  done = true;
  listeners.forEach((listener) => listener());
}

export function onIntroDone(listener: () => void) {
  if (done) listener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIntroDone() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => done,
    () => false
  );
}

export function isIntroDone() {
  return done;
}
