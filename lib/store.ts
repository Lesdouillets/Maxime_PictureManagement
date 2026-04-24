"use client";

import { useSyncExternalStore } from "react";
import type { AppState, ImageRecord, Tag } from "@/lib/types";
import { EMPTY_STATE } from "@/lib/types";

interface Store {
  state: AppState;
  sha: string | null;
  status: "idle" | "loading" | "syncing" | "error";
  lastError: string | null;
  source: "api" | "static" | "empty" | null;
}

let current: Store = {
  state: EMPTY_STATE,
  sha: null,
  status: "idle",
  lastError: null,
  source: null,
};

const listeners = new Set<() => void>();

export function getStore(): Store {
  return current;
}

export function setStore(patch: Partial<Store>): void {
  current = { ...current, ...patch };
  for (const l of listeners) l();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function serverSnapshot(): Store {
  return {
    state: EMPTY_STATE,
    sha: null,
    status: "idle",
    lastError: null,
    source: null,
  };
}

export function useStore(): Store {
  return useSyncExternalStore(subscribe, getStore, serverSnapshot);
}

// Derived helpers

export function toImageRecord(state: AppState, imageId: string): ImageRecord | null {
  const img = state.images.find((i) => i.id === imageId);
  if (!img) return null;
  const tagsById = new Map(state.tags.map((t) => [t.id, t]));
  const links = state.image_tags
    .filter((l) => l.image_id === imageId)
    .map((l) => {
      const tag = tagsById.get(l.tag_id);
      return tag ? { tag, weight: l.weight } : null;
    })
    .filter((x): x is { tag: Tag; weight: number } => x !== null);
  return { ...img, tags: links };
}

export function allImageRecords(state: AppState): ImageRecord[] {
  return state.images
    .map((img) => toImageRecord(state, img.id))
    .filter((x): x is ImageRecord => x !== null);
}

export function tagUsageCount(state: AppState, tagId: string): number {
  return state.image_tags.filter((l) => l.tag_id === tagId).length;
}
