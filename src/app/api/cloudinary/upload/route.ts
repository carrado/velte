import { NextResponse } from "next/server";

import { uploadToCloudinaryServer } from "@/lib/server/cloudinary";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function scopedFolder(raw: FormDataEntryValue | null): string {
  let folder = (typeof raw === "string" && raw.trim()) || "velte/products";
  if (!folder.startsWith("velte/") && folder !== "velte") {
    folder = `velte/${folder.replace(/^\/+/, "")}`;
  }
  return folder;
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Choose a photo to upload." },
        { status: 400 },
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "That photo is too large to upload." },
        { status: 400 },
      );
    }

    const folder = scopedFolder(form.get("folder"));
    const profile = form.get("profile") === "advert" ? "advert" : "default";
    const bytes = Buffer.from(await file.arrayBuffer());
    const url = await uploadToCloudinaryServer(bytes, {
      folder,
      profile,
      filename: file.name || "upload.webp",
    });

    return NextResponse.json({ url });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to upload that photo";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
