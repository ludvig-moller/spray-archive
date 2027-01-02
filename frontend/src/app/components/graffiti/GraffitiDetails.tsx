import { Download } from "lucide-react";
import Link from "next/link";
import type { Comment } from "@/app/lib/comments";
import { formatDate } from "@/app/lib/dates";
import type { Graffiti } from "@/app/lib/graffiti";
import { buttonClasses } from "../ui/Button";
import Comments from "./Comments";
import GraffitiLocationMapLoader from "./GraffitiLocationMapLoader";
import LikeButton from "./LikeButton";

function artistName(graffiti: Pick<Graffiti, "tag">) {
  return graffiti.tag ?? "unknown artist";
}

export function graffitiTitle(graffiti: Pick<Graffiti, "tag">) {
  return `Graffiti by ${artistName(graffiti)}`;
}

function photoFileName(graffiti: Pick<Graffiti, "tag">) {
  const name = graffitiTitle(graffiti)
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

  return `${name}.jpg`;
}

type GraffitiDetailsProps = {
  graffiti: Graffiti;
  comments: Comment[];
};

export default function GraffitiDetails({
  graffiti,
  comments,
}: GraffitiDetailsProps) {
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <h1 className="text-2xl font-bold">{graffitiTitle(graffiti)}</h1>

      <img
        src={graffiti.imageUrl}
        alt={`Photo of graffiti by ${artistName(graffiti)}`}
        className="max-h-[70vh] w-full rounded bg-neutral-100 object-contain"
      />

      <div className="flex flex-wrap items-center gap-3">
        <LikeButton
          graffitiId={graffiti.id}
          initialCount={graffiti.likeCount}
        />
        <a
          href={graffiti.imageUrl}
          download={photoFileName(graffiti)}
          className={`${buttonClasses("secondary")} inline-flex items-center gap-2`}
        >
          <Download aria-hidden="true" size={20} />
          Download photo
        </a>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="font-medium">Tag</dt>
        <dd>
          {graffiti.tag ? (
            <Link
              href={`/?${new URLSearchParams({ tag: graffiti.tag })}`}
              className="underline"
            >
              {graffiti.tag} <span className="sr-only">(show on the map)</span>
            </Link>
          ) : (
            "Unknown"
          )}
        </dd>

        <dt className="font-medium">Date photographed</dt>
        <dd>
          {graffiti.photographedAt
            ? formatDate(graffiti.photographedAt)
            : "Unknown"}
        </dd>

        {graffiti.description && (
          <>
            <dt className="font-medium">Description</dt>
            <dd className="whitespace-pre-line">{graffiti.description}</dd>
          </>
        )}

        <dt className="font-medium">Uploaded</dt>
        <dd>
          by {graffiti.username} on {formatDate(graffiti.createdAt)}
        </dd>
      </dl>

      <section aria-labelledby="location-heading">
        <h2 id="location-heading" className="mb-2 text-xl font-bold">
          Location
        </h2>
        <GraffitiLocationMapLoader
          latitude={graffiti.latitude}
          longitude={graffiti.longitude}
        />
      </section>

      <Comments graffitiId={graffiti.id} initialComments={comments} />
    </article>
  );
}
