"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// Keep the first render identical to the server until React hydrates the controls.
export function useClientReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
