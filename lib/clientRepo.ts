"use client";

import {
  commitState,
  deleteImageFile,
  loadState,
  uploadImageFile,
} from "@/lib/gitSync";
import { getStore, setStore } from "@/lib/store";
import type { AppState, Tag, TagKind } from "@/lib/types";

export async function initialLoad(): Promise<void> {
  setStore({ status: "loading", lastError: null });
  try {
    const { state, sha, source } = await loadState();
    setStore({ state, sha, source, status: "idle" });
  } catch (err) {
    setStore({
      status: "error",
      lastError: err instanceof Error ? err.message : String(err),
    });
  }
}

async function applyCommit(next: AppState, message: string): Promise<void> {
  const prev = getStore();
  setStore({ status: "syncing", lastError: null, state: next });
  try {
    const sha = await commitState(next, prev.sha, message);
    setStore({ state: next, sha, status: "idle" });
  } catch (err) {
    setStore({
      state: prev.state,
      sha: prev.sha,
      status: "error",
      lastError: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

// ---- Tags ----

export async function createTag(kind: TagKind, value: string): Promise<Tag> {
  const { state } = getStore();
  const existing = state.tags.find(
    (t) => t.kind === kind && t.value.toLowerCase() === value.toLowerCase()
  );
  if (existing) return existing;
  const tag: Tag = { id: crypto.randomUUID(), kind, value };
  const next: AppState = { ...state, tags: [...state.tags, tag] };
  await applyCommit(next, `feat(tag): add ${kind}:${value}`);
  return tag;
}

export async function updateTag(
  id: string,
  patch: { kind?: TagKind; value?: string }
): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    tags: state.tags.map((t) => (t.id === id ? { ...t, ...patch } : t)),
  };
  await applyCommit(next, `chore(tag): update ${id}`);
}

export async function deleteTag(id: string): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    tags: state.tags.filter((t) => t.id !== id),
    image_tags: state.image_tags.filter((l) => l.tag_id !== id),
  };
  await applyCommit(next, `chore(tag): delete ${id}`);
}

// ---- Images ----

export async function uploadImage(file: File, alt: string | null): Promise<void> {
  const storagePath = await uploadImageFile(file, file.name);
  const { state } = getStore();
  const id = crypto.randomUUID();
  const next: AppState = {
    ...state,
    images: [
      {
        id,
        storage_path: storagePath,
        alt_text: alt,
        created_at: new Date().toISOString(),
      },
      ...state.images,
    ],
  };
  await applyCommit(next, `feat(image): add ${alt ?? id}`);
}

export async function updateImage(
  id: string,
  patch: { alt_text?: string | null }
): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    images: state.images.map((i) => (i.id === id ? { ...i, ...patch } : i)),
  };
  await applyCommit(next, `chore(image): update ${id}`);
}

export async function deleteImage(id: string): Promise<void> {
  const { state } = getStore();
  const target = state.images.find((i) => i.id === id);
  if (!target) return;
  const next: AppState = {
    ...state,
    images: state.images.filter((i) => i.id !== id),
    image_tags: state.image_tags.filter((l) => l.image_id !== id),
    overrides: state.overrides.filter((o) => o.image_id !== id),
  };
  await applyCommit(next, `chore(image): delete ${id}`);
  try {
    await deleteImageFile(target.storage_path);
  } catch {
    // binary delete best-effort
  }
}

// ---- Image tags ----

export async function attachTagToImage(
  imageId: string,
  params: { tag_id?: string; kind?: TagKind; value?: string; weight: number }
): Promise<void> {
  let tagId = params.tag_id;
  const { state } = getStore();
  let working = state;

  if (!tagId) {
    if (!params.kind || !params.value?.trim()) {
      throw new Error("Need kind/value to create tag");
    }
    const existing = state.tags.find(
      (t) =>
        t.kind === params.kind &&
        t.value.toLowerCase() === params.value!.toLowerCase()
    );
    if (existing) {
      tagId = existing.id;
    } else {
      const tag: Tag = {
        id: crypto.randomUUID(),
        kind: params.kind,
        value: params.value.trim(),
      };
      tagId = tag.id;
      working = { ...working, tags: [...working.tags, tag] };
    }
  }

  const others = working.image_tags.filter(
    (l) => !(l.image_id === imageId && l.tag_id === tagId)
  );
  const next: AppState = {
    ...working,
    image_tags: [...others, { image_id: imageId, tag_id: tagId!, weight: params.weight }],
  };
  await applyCommit(next, `chore(image-tag): attach on ${imageId}`);
}

export async function detachTagFromImage(
  imageId: string,
  tagId: string
): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    image_tags: state.image_tags.filter(
      (l) => !(l.image_id === imageId && l.tag_id === tagId)
    ),
  };
  await applyCommit(next, `chore(image-tag): detach ${tagId} from ${imageId}`);
}

export async function setTagWeight(
  imageId: string,
  tagId: string,
  weight: number
): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    image_tags: state.image_tags.map((l) =>
      l.image_id === imageId && l.tag_id === tagId ? { ...l, weight } : l
    ),
  };
  await applyCommit(next, `chore(image-tag): weight ${imageId}/${tagId}`);
}

// ---- Overrides ----

export async function setOverride(eventKey: string, imageId: string): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    overrides: [
      ...state.overrides.filter((o) => o.event_key !== eventKey),
      { event_key: eventKey, image_id: imageId, created_at: new Date().toISOString() },
    ],
  };
  await applyCommit(next, `feat(override): ${eventKey}`);
}

export async function clearOverride(eventKey: string): Promise<void> {
  const { state } = getStore();
  const next: AppState = {
    ...state,
    overrides: state.overrides.filter((o) => o.event_key !== eventKey),
  };
  await applyCommit(next, `chore(override): clear ${eventKey}`);
}
