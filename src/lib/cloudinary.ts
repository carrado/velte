// Images only — video upload was removed (2026-07-31); revisit on the
// mobile app phase.

// Resize to maxPx on the longest side and encode as WebP at the given quality.
// Falls back to the original file if the browser doesn't support Canvas or toBlob.
function compressImage(file: File, maxPx = 1200, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    let settled = false;
    const finish = (next: File) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      resolve(next);
    };

    const timer = window.setTimeout(() => finish(file), 8000);

    img.onload = () => {
      window.clearTimeout(timer);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) =>
          finish(
            blob
              ? new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
                  type: "image/webp",
                })
              : file,
          ),
        "image/webp",
        quality,
      );
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      finish(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadToCloudinary(
  file: File,
  folder: string,
  profile: "advert" | "default",
  maxPx = 1200,
  quality = 0.8,
): Promise<string> {
  const uploadFile = await compressImage(file, maxPx, quality);
  const form = new FormData();
  form.append("file", uploadFile);
  form.append("folder", folder);
  form.append("profile", profile);

  const res = await fetch("/api/cloudinary/upload", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Media upload failed");
  }

  const data = (await res.json()) as { url?: string };
  if (!data.url) throw new Error("Media upload failed");
  return data.url;
}

export async function uploadProductMedia(
  file: File,
  folder = "velte/products",
): Promise<string> {
  return uploadToCloudinary(file, folder, "default", 1200, 0.8);
}

export async function uploadAdvertMedia(
  file: File,
  folder = "velte/adverts",
): Promise<string> {
  return uploadToCloudinary(file, folder, "advert", 1400, 0.88);
}

export async function uploadAvatarToCloudinary(file: File): Promise<string> {
  return uploadToCloudinary(file, "velte/avatars", "default", 512, 0.85);
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
// Not a real business limit — compressImage() above always re-encodes to a
// ~1200px WebP before upload regardless of the original's size, so the
// actual uploaded bytes are already optimized. This is purely a browser
// crash-prevention ceiling: decoding a truly enormous original (e.g. a
// 50MP camera RAW-adjacent JPEG) into an <img>/Canvas can still stall or OOM
// a low-end phone before compression even gets a chance to run.
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

// Cloudinary auto-optimizes format (serves WebP/AVIF per what the requesting
// browser supports) and quality on the fly through this transform — a large
// bandwidth cut per view, which is what actually scales with buyer traffic
// (not upload volume, which is already low thanks to compressImage above).
// Safe no-op on a non-Cloudinary URL.
export function optimizedImageUrl(url: string): string {
  if (!url.includes("res.cloudinary.com/") || !url.includes("/upload/"))
    return url;
  return url.replace("/upload/", "/upload/f_auto,q_auto/");
}

export function validateImageFile(file: File): string | null {
  const typeOk = ALLOWED_TYPES.includes(file.type) || file.type === "image/jpg";
  // Windows Explorer often hands over an empty MIME type. Accept those when
  // the filename is a photo we already allow.
  const name = (file.name || "").toLowerCase();
  const extOk = [".jpg", ".jpeg", ".png", ".webp"].some((ext) =>
    name.endsWith(ext),
  );
  if (!typeOk && !(file.type === "" && extOk))
    return "Only JPG, PNG, or WebP images are allowed";
  if (file.size > MAX_BYTES) return "That photo is too large to process";
  return null;
}
