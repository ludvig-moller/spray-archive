import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GraffitiDetails, {
  graffitiTitle,
} from "@/app/components/graffiti/GraffitiDetails";
import { getComments } from "@/app/lib/comments";
import { getGraffitiById } from "@/app/lib/graffiti";

type GraffitiPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: GraffitiPageProps): Promise<Metadata> {
  const graffiti = await getGraffitiById((await params).id);
  if (!graffiti) notFound();

  return { title: graffitiTitle(graffiti) };
}

export default async function GraffitiPage({ params }: GraffitiPageProps) {
  const { id } = await params;
  const [graffiti, comments] = await Promise.all([
    getGraffitiById(id),
    getComments(id),
  ]);

  if (!graffiti) notFound();

  return <GraffitiDetails graffiti={graffiti} comments={comments} />;
}
