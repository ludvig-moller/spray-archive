"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getLike, setLike } from "@/app/lib/likes";
import { useAuth } from "../auth/AuthProvider";
import Button, { buttonClasses } from "../ui/Button";

type LikeButtonProps = {
  graffitiId: string;
  initialCount: number;
};

export default function LikeButton({
  graffitiId,
  initialCount,
}: LikeButtonProps) {
  const { user, setUser } = useAuth();
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState<boolean>();
  const [error, setError] = useState("");
  const isSending = useRef(false);

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    getLike(graffitiId, controller.signal)
      .then((status) => {
        if (controller.signal.aborted) return;

        if (!status) {
          setUser(null);
          return;
        }

        setLiked(status.liked);
        setCount(status.likeCount);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        console.error(error);
        setLiked(false);
      });

    return () => controller.abort();
  }, [graffitiId, userId, setUser]);

  async function handleClick() {
    if (isSending.current) return;

    isSending.current = true;
    setError("");

    try {
      const status = await setLike(graffitiId, !liked);

      if (!status) {
        setUser(null);
        router.push("/login");
        return;
      }

      setLiked(status.liked);
      setCount(status.likeCount);
    } catch (error) {
      console.error(error);
      setError("Could not save your like. Try again.");
    } finally {
      isSending.current = false;
    }
  }

  const layout = "inline-flex items-center gap-2";
  const countText = `${count} ${count === 1 ? "like" : "likes"}`;

  if (user === null) {
    return (
      <Link href="/login" className={`${buttonClasses("secondary")} ${layout}`}>
        <Heart aria-hidden="true" size={20} />
        <span>
          {countText} <span className="sr-only">(log in to like)</span>
        </span>
      </Link>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        className={`${layout} cursor-pointer`}
        aria-pressed={liked ?? false}
        disabled={liked === undefined}
        onClick={handleClick}
      >
        <Heart
          aria-hidden="true"
          size={20}
          className={liked ? "fill-current text-red-700" : ""}
        />
        <span>
          {countText} <span className="sr-only">(like this graffiti)</span>
        </span>
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
