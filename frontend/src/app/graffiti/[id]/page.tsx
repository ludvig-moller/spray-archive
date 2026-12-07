export default async function GraffitiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <h1>Graffiti {id}</h1>;
}
