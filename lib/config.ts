// Configuration du repo GitHub qui sert de base de donnees.
// Ajuste ces constantes si tu forkes le projet.

export const REPO_OWNER = "Lesdouillets";
export const REPO_NAME = "Maxime_PictureManagement";
export const REPO_BRANCH = "main";

export const STATE_PATH = "public/data/state.json";
export const IMAGES_DIR = "public/data/images";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function assetUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return `${BASE_PATH}${path}`;
  return `${BASE_PATH}/${path}`;
}
