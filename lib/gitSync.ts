"use client";

import {
  IMAGES_DIR,
  REPO_BRANCH,
  REPO_NAME,
  REPO_OWNER,
  STATE_PATH,
} from "@/lib/config";
import { EMPTY_STATE, type AppState } from "@/lib/types";

const TOKEN_KEY = "gh_pat";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export function hasToken(): boolean {
  return !!getToken();
}

async function gh(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  if (!token) throw new GitSyncError("Missing GitHub token");
  return fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers ?? {}),
    },
  });
}

export class GitSyncError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

function utf8ToBase64(input: string): string {
  return btoa(unescape(encodeURIComponent(input)));
}

function base64ToUtf8(input: string): string {
  return decodeURIComponent(escape(atob(input)));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export interface LoadedState {
  state: AppState;
  sha: string | null;
  source: "api" | "static" | "empty";
}

export async function loadState(): Promise<LoadedState> {
  if (hasToken()) {
    try {
      const res = await gh(
        `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${STATE_PATH}?ref=${REPO_BRANCH}`
      );
      if (res.ok) {
        const data = (await res.json()) as { content: string; sha: string };
        const content = base64ToUtf8(data.content.replace(/\n/g, ""));
        const state = JSON.parse(content) as AppState;
        return { state, sha: data.sha, source: "api" };
      }
      if (res.status === 404) {
        return { state: EMPTY_STATE, sha: null, source: "empty" };
      }
    } catch {
      // fall through to static
    }
  }

  try {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const res = await fetch(`${base}/data/state.json`, { cache: "no-store" });
    if (res.ok) {
      const state = (await res.json()) as AppState;
      return { state, sha: null, source: "static" };
    }
  } catch {
    // ignore
  }
  return { state: EMPTY_STATE, sha: null, source: "empty" };
}

export async function commitState(
  state: AppState,
  sha: string | null,
  message = "chore(state): update"
): Promise<string> {
  const content = utf8ToBase64(JSON.stringify(state, null, 2) + "\n");
  const body: Record<string, unknown> = {
    message,
    content,
    branch: REPO_BRANCH,
  };
  if (sha) body.sha = sha;
  const res = await gh(
    `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${STATE_PATH}`,
    {
      method: "PUT",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
    }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new GitSyncError(`commit state failed: ${err}`, res.status);
  }
  const data = (await res.json()) as { content: { sha: string } };
  return data.content.sha;
}

export async function uploadImageFile(
  file: File | Blob,
  filename: string
): Promise<string> {
  const ext = filename.includes(".") ? filename.split(".").pop()! : "bin";
  const id = crypto.randomUUID();
  const repoPath = `${IMAGES_DIR}/${id}.${ext}`;
  const publicPath = `/data/images/${id}.${ext}`;

  const buffer = await file.arrayBuffer();
  const b64 = bytesToBase64(new Uint8Array(buffer));
  const res = await gh(`/repos/${REPO_OWNER}/${REPO_NAME}/contents/${repoPath}`, {
    method: "PUT",
    body: JSON.stringify({
      message: `feat(image): upload ${id}.${ext}`,
      content: b64,
      branch: REPO_BRANCH,
    }),
    headers: { "content-type": "application/json" },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new GitSyncError(`upload failed: ${err}`, res.status);
  }
  return publicPath;
}

export async function deleteImageFile(storagePath: string): Promise<void> {
  if (!storagePath.startsWith("/data/images/")) return;
  const repoPath = "public" + storagePath;
  const lookup = await gh(
    `/repos/${REPO_OWNER}/${REPO_NAME}/contents/${repoPath}?ref=${REPO_BRANCH}`
  );
  if (!lookup.ok) return;
  const { sha } = (await lookup.json()) as { sha: string };
  await gh(`/repos/${REPO_OWNER}/${REPO_NAME}/contents/${repoPath}`, {
    method: "DELETE",
    body: JSON.stringify({
      message: `chore(image): delete ${repoPath}`,
      sha,
      branch: REPO_BRANCH,
    }),
    headers: { "content-type": "application/json" },
  });
}
