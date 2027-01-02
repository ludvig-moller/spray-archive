import type { FormErrors } from "./forms";

export type GraffitiMarker = {
  id: string;
  latitude: number;
  longitude: number;
  tag: string | null;
};

export type GraffitiCluster = {
  latitude: number;
  longitude: number;
  count: number;
};

export type GraffitiInView = {
  items: GraffitiMarker[];
  clusters: GraffitiCluster[];
  count: number;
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
  likeCount: number;
};

export type CreateGraffitiResult =
  { graffiti: Graffiti } | { errors: FormErrors };

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_TOO_LARGE = "The photo can't be larger than 10 MB.";

type GraffitiMapResponse = {
  items: GraffitiMarker[];
  clusters: GraffitiCluster[];
};

async function getGraffitiInBounds(
  bounds: string,
  tag: string | undefined,
  zoom: number | undefined,
  signal?: AbortSignal,
): Promise<GraffitiMapResponse> {
  const params = new URLSearchParams({ bounds });
  if (tag) params.set("tag", tag);
  if (zoom !== undefined) params.set("zoom", String(zoom));

  const response = await fetch(`/api/graffiti?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`Could not load graffiti (status ${response.status})`);
  }

  return response.json();
}

export async function getGraffitiInView(
  bounds: string,
  tag?: string,
  zoom?: number,
  signal?: AbortSignal,
): Promise<GraffitiInView> {
  const [west, south, east, north] = bounds.split(",").map(Number);

  const copies = [-360, 0, 360]
    .map((offset) => ({
      offset,
      west: Math.max(west - offset, -180),
      east: Math.min(east - offset, 180),
    }))
    .filter((copy) => copy.west < copy.east);

  const showsWholeWorld = east - west >= 360;
  const areas = showsWholeWorld ? [{ west: -180, east: 180 }] : copies;

  const responses = await Promise.all(
    areas.map((area) =>
      getGraffitiInBounds(
        [area.west, south, area.east, north].join(","),
        tag,
        zoom,
        signal,
      ),
    ),
  );

  function placeInCopies<T extends { longitude: number }>(
    select: (response: GraffitiMapResponse) => T[],
  ) {
    return copies.flatMap((copy, index) =>
      select(responses[showsWholeWorld ? 0 : index])
        .filter(
          ({ longitude }) => longitude >= copy.west && longitude <= copy.east,
        )
        .map((pin) => ({ ...pin, longitude: pin.longitude + copy.offset })),
    );
  }

  return {
    items: placeInCopies((response) => response.items),
    clusters: placeInCopies((response) => response.clusters),
    count: responses.reduce(
      (total, { items, clusters }) =>
        clusters.reduce((sum, { count }) => sum + count, total + items.length),
      0,
    ),
  };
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
