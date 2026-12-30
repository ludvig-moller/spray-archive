import type { FormErrors } from "./forms";

export type GraffitiMarker = {
  id: string;
  latitude: number;
  longitude: number;
  tag: string | null;
};

export type Graffiti = {
  id: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  tag: string | null;
  description: string | null;
  photographedAt: string | null;
  createdAt: string;
  username: string;
};

export type CreateGraffitiResult =
  { graffiti: Graffiti } | { errors: FormErrors };

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_TOO_LARGE = "The photo can't be larger than 10 MB.";

type GraffitiMapResponse = {
  items: GraffitiMarker[];
};

async function getGraffitiInBounds(
  bounds: string,
  tag: string | undefined,
  signal?: AbortSignal,
): Promise<GraffitiMarker[]> {
  const params = new URLSearchParams({ bounds });
  if (tag) params.set("tag", tag);

  const response = await fetch(`/api/graffiti?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`Could not load graffiti (status ${response.status})`);
  }

  const body: GraffitiMapResponse = await response.json();
  return body.items;
}

export async function getGraffitiInView(
  bounds: string,
  tag?: string,
  signal?: AbortSignal,
): Promise<GraffitiMarker[]> {
  const [west, south, east, north] = bounds.split(",").map(Number);

  const requests = [-360, 0, 360]
    .map((offset) => ({
      offset,
      west: Math.max(west - offset, -180),
      east: Math.min(east - offset, 180),
    }))
    .filter((part) => part.west < part.east)
    .map(async (part) => {
      const partBounds = [part.west, south, part.east, north].join(",");
      const items = await getGraffitiInBounds(partBounds, tag, signal);
      return items.map((item) => ({
        ...item,
        longitude: item.longitude + part.offset,
      }));
    });

  return (await Promise.all(requests)).flat();
}

export async function createGraffiti(
  data: FormData,
): Promise<CreateGraffitiResult> {
  const response = await fetch("/api/graffiti", { method: "POST", body: data });

  if (response.ok) {
    return { graffiti: await response.json() };
  }

  if (response.status === 400) {
    const problem: { errors: FormErrors } = await response.json();
    return { errors: problem.errors };
  }

  if (response.status === 401) {
    return { errors: { "": ["You have been logged out. Log in again."] } };
  }

  if (response.status === 413) {
    return { errors: { photo: [PHOTO_TOO_LARGE] } };
  }

  throw new Error(`Could not upload the graffiti (status ${response.status})`);
}

export async function getGraffitiById(id: string): Promise<Graffiti | null> {
  const apiUrl = process.env.API_URL ?? "http://localhost:8080";
  const response = await fetch(
    `${apiUrl}/api/graffiti/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new Error(`Could not load the graffiti (status ${response.status})`);
  }

  return response.json();
}
