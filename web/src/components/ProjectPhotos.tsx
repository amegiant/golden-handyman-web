"use client";

import { record } from "@/lib/measurement";
import { useRef, useState, type ChangeEvent } from "react";

const MAX_FILE = 12 * 1024 * 1024;
const supported = ["image/jpeg", "image/png", "image/webp"];

async function compress(file: File, number: number) {
  if (!supported.includes(file.type) || !file.size || file.size > MAX_FILE) throw new Error();
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    if (image.width * image.height > 48_000_000) throw new Error();
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error();
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Re-encode only the decoded pixels. Never keep file names or metadata.
    const output = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", .8));
    if (!output || output.type !== "image/jpeg" || output.size > 2 * 1024 * 1024) throw new Error();
    return new File([output], "project-" + number + ".jpg", { type: output.type });
  } finally {
    image.close();
  }
}

export function ProjectPhotos() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [error, setError] = useState(false);

  function reset(reason = "") {
    if (input.current) input.current.value = "";
    setCount(0);
    setMessage(reason);
    setError(!!reason);
  }

  async function select(event: ChangeEvent<HTMLInputElement>) {
    const target = event.currentTarget;
    const files = Array.from(target.files ?? []);
    reset();
    if (!files.length) return;
    if (files.length > 5) return reset("Choose up to 5 photos at a time.");
    setBusy(true);
    setMessage("Preparing your photos…");
    try {
      const transfer = new DataTransfer();
      for (const [i, file] of files.entries()) transfer.items.add(await compress(file, i + 1));
      target.files = transfer.files;
      if (target.files.length !== files.length) throw new Error();
      setCount(files.length);
      record({ name: "photo_upload", photoCount: files.length });
      setMessage(files.length === 1 ? "1 photo ready." : files.length + " photos ready.");
    } catch {
      reset("Choose readable JPEG, PNG or WebP photos, up to 12 MB each.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wide project-photos">
      <label>Photos (up to 5)
        <input ref={input} name="photos" type="file" accept={supported.join(",")} multiple disabled={busy}
          aria-describedby="photo-help photo-status" aria-invalid={error} onChange={select} />
      </label>
      <small id="photo-help">Optional. A wide photo and a close-up help us understand the job.</small>
      <div id="photo-status" role="status" aria-busy={busy} className={error ? "form-error" : ""}>{message}</div>
      {count > 0 && <button type="button" className="clear-photos" onClick={() => reset()}>Remove photos</button>}
    </div>
  );
}
