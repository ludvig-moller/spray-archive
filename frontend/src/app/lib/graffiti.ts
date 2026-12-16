export type GraffitiMarker = {
  id: string;
  latitude: number;
  longitude: number;
  tag: string | null;
};

type GraffitiMapResponse = {
  items: GraffitiMarker[];
};

async function getGraffitiInBounds(
  bounds: string,
  signal?: AbortSignal,
): Promise<GraffitiMarker[]> {
  const params = new URLSearchParams({ bounds });
  const response = await fetch(`/api/graffiti?${params}`, { signal });

  if (!response.ok) {
    throw new Error(`Could not load graffiti (status ${response.status})`);
  }

  const body: GraffitiMapResponse = await response.json();
  return body.items;
}

export async function getGraffitiInView(
  bounds: string,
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
      const items = await getGraffitiInBounds(partBounds, signal);
      return items.map((item) => ({
        ...item,
        longitude: item.longitude + part.offset,
      }));
    });

  return (await Promise.all(requests)).flat();
}
