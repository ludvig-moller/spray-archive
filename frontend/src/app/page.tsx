import MapLoader from "./components/map/MapLoader";
import TagFilter from "./components/map/TagFilter";

type MapPageProps = {
  searchParams: Promise<{ tag?: string | string[] }>;
};

async function getTag(searchParams: MapPageProps["searchParams"]) {
  const { tag } = await searchParams;
  const firstTag = Array.isArray(tag) ? tag[0] : tag;
  return firstTag?.trim() || undefined;
}

export default async function MapPage({ searchParams }: MapPageProps) {
  const tag = await getTag(searchParams);

  return (
    <div className="absolute inset-0">
      <h1 className="sr-only">Graffiti map</h1>
      <div className="absolute inset-x-3 top-3 z-10 sm:inset-x-auto sm:left-1/2 sm:w-max sm:-translate-x-1/2">
        <TagFilter tag={tag} />
      </div>
      <MapLoader tag={tag} />
    </div>
  );
}
