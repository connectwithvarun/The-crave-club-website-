import sharp from "sharp";
import { getAdminSession } from "@/lib/auth";
import { canAccessAdminPage } from "@/lib/admin-access";
import { createClient } from "@/lib/supabase/server";
import { collections, maxBytes } from "@/lib/media";
import { z } from "zod";

export const runtime = "nodejs";

function fail(message: string, status: number) {
  return Response.json({ message }, { status });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session || !canAccessAdminPage(session.roles, "/admin/media")) {
    return fail("Sign in as an owner or manager.", session ? 403 : 401);
  }
  if (Number(request.headers.get("content-length")) > maxBytes + 65536) {
    return fail("Choose an image up to 8 MB.", 413);
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const collection = z.enum(collections).safeParse(form?.get("collection"));
  if (!(file instanceof File) || !file.size || !collection.success) return fail("Choose a photo and collection.", 400);
  if (file.size > maxBytes) return fail("Choose an image up to 8 MB.", 413);

  // Decode actual image bytes and strip metadata. Never serve raw uploaded SVG markup.
  let photo;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40000000 });
    const { format, pages } = await image.metadata();
    if (!["jpeg", "png", "webp", "svg"].includes(format) || (pages ?? 1) > 1) {
      return fail("Choose a still JPG, PNG, WebP or SVG image.", 415);
    }
    const output = image.autoOrient();
    if (format === "svg") output.png();
    else if (format === "jpeg") output.jpeg({ quality: 95 });
    else if (format === "webp") output.webp({ quality: 95 });
    photo = await output.toBuffer({ resolveWithObject: true });
  } catch {
    return fail("Cannot read this image. Choose a valid photo under 40 megapixels.", 415);
  }
  if (photo.data.length > maxBytes) return fail("Processed image exceeds 8 MB. Choose a smaller image.", 413);
  const { width, height, format } = photo.info;
  const filename = (file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "photo") + "." + format;
  const path = "library/" + crypto.randomUUID() + "." + format;
  const mime = "image/" + format;
  const db = await createClient();
  const bucket = db.storage.from("crave-media");
  const upload = await bucket.upload(path, photo.data, { contentType: mime, upsert: false });
  if (upload.error) return fail("Storage upload failed. Check your access and try again.", 502);

  const { data, error } = await db.from("media_assets").insert({
    filename, storage_path: path, public_url: bucket.getPublicUrl(path).data.publicUrl,
    mime_type: mime, size_bytes: photo.data.length, width, height, uploaded_by: session.userId,
    collection: collection.data, alt_text: String(form?.get("alt") ?? "").trim().slice(0, 180) || null,
  }).select("*").single();
  if (error || !data) {
    // Only remove the new object when the database explicitly rejected the write.
    if (error?.code && /^[0-9A-Z]{5}$/.test(error.code)) await bucket.remove([path]);
    return fail("Library save could not be confirmed. Refresh before retrying.", 502);
  }
  return Response.json(data, { status: 201 });
}
