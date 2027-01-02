export type LikeStatus = {
  liked: boolean;
  likeCount: number;
};

async function requestLike(
  graffitiId: string,
  options: RequestInit,
): Promise<LikeStatus | null> {
  const response = await fetch(
    `/api/graffiti/${encodeURIComponent(graffitiId)}/like`,
    options,
  );

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error(`Could not load or save the like (${response.status})`);
  }

  return response.json();
}

/** Returns null when the user is no longer logged in. */
export function getLike(
  graffitiId: string,
  signal?: AbortSignal,
): Promise<LikeStatus | null> {
  return requestLike(graffitiId, { signal });
}

/** Returns null when the user is no longer logged in. */
export function setLike(
  graffitiId: string,
  liked: boolean,
): Promise<LikeStatus | null> {
  return requestLike(graffitiId, { method: liked ? "PUT" : "DELETE" });
}
