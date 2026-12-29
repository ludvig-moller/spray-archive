import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createGraffiti, type Graffiti } from "@/app/lib/graffiti";
import UploadForm from "./UploadForm";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/graffiti", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/graffiti")>()),
  createGraffiti: vi.fn(),
}));
// next/dynamic loads the map later; the test uses the picker directly.
vi.mock("../map/LocationPickerLoader", async () => ({
  default: (await import("../map/LocationPicker")).default,
}));

const photo = new File(["photo"], "photo.jpg", { type: "image/jpeg" });

function photoInput() {
  return screen.getByLabelText("Photo (required)");
}

async function placePin() {
  screen.getByRole("region", { name: "Choose location" }).focus();
  await userEvent.keyboard("{Enter}");
}

function submit() {
  return userEvent.click(screen.getByRole("button", { name: "Upload" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("UploadForm", () => {
  it("uploads the graffiti and opens its page", async () => {
    vi.mocked(createGraffiti).mockResolvedValue({
      graffiti: { id: "abc" } as Graffiti,
    });
    render(<UploadForm />);

    await userEvent.upload(photoInput(), photo);
    await placePin();
    await userEvent.type(screen.getByLabelText("Tag (optional)"), "dyre");
    await submit();

    const data = vi.mocked(createGraffiti).mock.calls[0][0];
    // jsdom's FormData doesn't see files added by userEvent.upload (browsers do),
    // so only check that the field is sent.
    expect(data.has("photo")).toBe(true);
    expect(data.get("latitude")).toBe("25");
    expect(data.get("longitude")).toBe("10");
    expect(data.get("tag")).toBe("dyre");
    expect(data.has("description")).toBe(false);
    expect(data.has("photographedAt")).toBe(false);
    expect(router.push).toHaveBeenCalledWith("/graffiti/abc");
  });

  it("shows a preview of the chosen photo", async () => {
    render(<UploadForm />);

    await userEvent.upload(photoInput(), photo);

    expect(
      screen.getByRole("img", { name: "Preview of the selected photo" }),
    ).toHaveAttribute("src", "blob:preview");
  });

  it("asks for a photo and a pin before sending", async () => {
    render(<UploadForm />);

    await submit();

    expect(photoInput()).toHaveAccessibleDescription(/Choose a photo\./);
    expect(photoInput()).toHaveFocus();
    expect(
      screen.getByRole("region", { name: "Choose location" }),
    ).toHaveAccessibleDescription(/Place a pin on the map\./);
    expect(createGraffiti).not.toHaveBeenCalled();
  });

  it("rejects a photo over 10 MB without sending it", async () => {
    const bigPhoto = new File(["x"], "big.jpg", { type: "image/jpeg" });
    Object.defineProperty(bigPhoto, "size", { value: 11 * 1024 * 1024 });
    render(<UploadForm />);

    await userEvent.upload(photoInput(), bigPhoto);
    await placePin();
    await submit();

    expect(photoInput()).toHaveAccessibleDescription(
      /The photo can't be larger than 10 MB\./,
    );
    expect(createGraffiti).not.toHaveBeenCalled();
  });

  it("shows an API error next to its field and moves focus there", async () => {
    vi.mocked(createGraffiti).mockResolvedValue({
      errors: { photographedAt: ["The date can't be in the future."] },
    });
    render(<UploadForm />);

    await userEvent.upload(photoInput(), photo);
    await placePin();
    await submit();

    const date = screen.getByLabelText("Date photographed (optional)");
    expect(date).toHaveAccessibleDescription(
      "The date can't be in the future.",
    );
    expect(date).toHaveFocus();
    expect(router.push).not.toHaveBeenCalled();
  });
});
