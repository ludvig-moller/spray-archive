"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent } from "react";
import type { FormErrors } from "@/app/lib/forms";
import {
  createGraffiti,
  MAX_PHOTO_BYTES,
  PHOTO_TOO_LARGE,
  type Graffiti,
} from "@/app/lib/graffiti";
import LocationPickerLoader from "../map/LocationPickerLoader";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";
import { useForm } from "../ui/useForm";

function today() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function validate(form: HTMLFormElement): FormErrors {
  const errors: FormErrors = {};
  const photo = form.querySelector<HTMLInputElement>('input[name="photo"]')
    ?.files?.[0];
  const latitude = form.querySelector<HTMLInputElement>(
    'input[name="latitude"]',
  )?.value;

  if (!photo) errors.photo = ["Choose a photo."];
  else if (photo.size > MAX_PHOTO_BYTES) errors.photo = [PHOTO_TOO_LARGE];

  if (!latitude) errors.latitude = ["Place a pin on the map."];

  return errors;
}

function withoutEmptyFields(data: FormData) {
  for (const [name, value] of [...data.entries()]) {
    if (typeof value === "string" && !value.trim()) data.delete(name);
  }
  return data;
}

export default function UploadForm() {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);

  const { formRef, errors, isSending, handleSubmit } = useForm<{
    graffiti: Graffiti;
  }>({
    send: (data) => createGraffiti(withoutEmptyFields(data)),
    onSuccess: ({ graffiti }) => router.push(`/graffiti/${graffiti.id}`),
    validate,
  });

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function showPreview(event: ChangeEvent<HTMLInputElement>) {
    const photo = event.target.files?.[0];
    setPreview(photo ? URL.createObjectURL(photo) : null);
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      {errors[""] && (
        <p role="alert" className="text-red-700">
          {errors[""].join(" ")}
        </p>
      )}
      <div>
        <TextField
          label="Photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hint="JPEG, PNG or WebP, up to 10 MB."
          required
          errors={errors.photo}
          onChange={showPreview}
        />
        {preview && (
          <img
            src={preview}
            alt="Preview of the selected photo"
            className="mt-2 max-h-64 rounded"
          />
        )}
      </div>
      <LocationPickerLoader
        errors={[...(errors.latitude ?? []), ...(errors.longitude ?? [])]}
      />
      <TextField
        label="Tag"
        name="tag"
        hint="The artist's tag, if you know it."
        autoCapitalize="characters"
        maxLength={20}
        errors={errors.tag}
      />
      <TextField
        label="Date photographed"
        name="photographedAt"
        type="date"
        max={today()}
        errors={errors.photographedAt}
      />
      <TextArea
        label="Description"
        name="description"
        rows={4}
        maxLength={1000}
        hint="Up to 1000 characters."
        errors={errors.description}
      />
      <Button type="submit">{isSending ? "Uploading..." : "Upload"}</Button>
    </form>
  );
}
