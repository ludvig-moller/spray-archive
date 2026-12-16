import MapLoader from "./components/map/MapLoader";

export default function MapPage() {
  return (
    <>
      <h1 className="sr-only">Graffiti map</h1>
      <div className="absolute inset-0">
        <MapLoader />
      </div>
    </>
  );
}
