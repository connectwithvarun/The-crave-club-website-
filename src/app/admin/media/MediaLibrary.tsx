"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Upload, X } from "lucide-react";
import { collections, maxBytes, originals, photoPatch, type Photo, type Target } from "@/lib/media";
import { createClient } from "@/lib/supabase/client";

const field = "w-full rounded-lg border-2 border-black bg-white px-3 py-2 text-sm";
const button = "inline-flex items-center justify-center gap-2 bg-[#D51519] text-[#FFF9E7] px-4 py-2 rounded-xl font-display tracking-wide hover:bg-black transition-colors cursor-pointer disabled:opacity-50";
const groups = { menu_items: "Menu items", categories: "Categories", website_sections: "Homepage" };

export default function MediaLibrary({ initialPhotos, initialTargets }: {
  initialPhotos: Photo[];
  initialTargets: Target[];
}) {
  const { ask, confirmation } = useConfirmation();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState(initialPhotos);
  const [targets, setTargets] = useState(initialTargets);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const target = selected ? targets[Number(selected)] : null;
  const usedBy = targets.filter(t => t.url === photo?.public_url);
  const visible = [...photos, ...originals].filter(asset =>
    (!filter || filter === asset.collection) &&
    [asset.filename, asset.alt_text, asset.collection].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );

  function open(asset: Photo | null) {
    setFile(null);
    setPreview("");
    setNotice("");
    setSelected("");
    setPhoto(asset);
    dialog.current?.showModal();
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setNotice("");
    try {
      if (!photo) {
        if (!file || file.size > maxBytes) throw new Error("Choose a photo up to 8 MB.");
        const response = await fetch("/api/admin/media", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        setPhotos(old => [result, ...old]);
        setPhoto(result);
        setFile(null);
        setQuery("");
        setFilter("");
        setNotice("Uploaded to the library. Select a destination to use this photo.");
      } else {
        const db = createClient();
        let update = db.from("media_assets").update({
          alt_text: String(form.get("alt")).trim() || null, collection: form.get("collection"),
        }).eq("id", photo.id);
        if (photo.updated_at) update = update.eq("updated_at", photo.updated_at);
        const { data, error } = await update.select().single();
        if (error || !data) throw new Error("Could not save details. Reload to check the latest version.");
        setPhotos(old => old.map(p => p.id === photo.id ? data : p));
        setPhoto(data);
        setNotice("Photo details saved.");
      }
      router.refresh();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Save failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function assign() {
    if (!photo || !target || busy) return;
    if (!(await ask({
      icon: "photo", title: "Use this photo?", action: "Use photo",
      message: <>Update <strong>{target.label}</strong>? Published pages will show this photo immediately.</>,
    }))) return;
    setBusy(true);
    setNotice("");
    try {
      const db = createClient();
      let content;
      if (target.table === "website_sections") {
        const { data, error } = await db.from("website_sections").select("published_content,updated_at").eq("id", target.id).single();
        if (error || !data || data.updated_at !== target.updated_at) throw new Error("Section changed");
        content = data.published_content;
      }
      let update = db.from(target.table).update(photoPatch(target, photo, content)).eq("id", target.id);
      if (target.updated_at) update = update.eq("updated_at", target.updated_at);
      const { data, error } = await update.select("id,updated_at").single();
      if (error || !data) throw new Error("Update failed");
      setTargets(old => old.map(t => t.table === target.table && t.id === target.id
        ? { ...t, updated_at: data.updated_at, url: t.key === target.key ? photo.public_url : t.url } : t));
      setNotice("Photo updated for " + target.label + ".");
      setSelected("");
      router.refresh();
    } catch {
      setNotice("Could not confirm the change. Reload to check the latest photo before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {confirmation}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">MEDIA LIBRARY</h1>
          <p className="text-sm text-black/70">Choose a photo to use it on the website. JPG, PNG, WebP or SVG up to 8 MB.</p>
        </div>
        <button type="button" className={button} onClick={() => open(null)}><Upload size={16}/> UPLOAD PHOTO</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="relative flex-1 min-w-40">
          <Search size={16} className="absolute left-3 top-3 opacity-50"/>
          <input type="search" aria-label="Search photos" placeholder="Search photos..." value={query}
            onChange={e => setQuery(e.target.value)} className={field + " pl-9"}/>
        </label>
        <select aria-label="Filter collection" value={filter} onChange={e => setFilter(e.target.value)} className={field + " sm:max-w-52 capitalize"}>
          <option value="">All collections</option>
          {collections.map(c => <option value={c} key={c}>{c.replaceAll("_"," ")}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {visible.map(asset => (
          <button key={asset.id} type="button" onClick={() => open(asset)}
            className="bg-white rounded-2xl border-2 border-black overflow-hidden text-left cursor-pointer hover:border-[#D51519]">
            <div className="aspect-square bg-[#FFF9E7] p-2 flex items-center justify-center">
              <img src={asset.public_url} alt="" className="w-full h-full object-contain food-cutout"/>
            </div>
            <div className="p-3 border-t border-black/15">
              <p className="font-bold text-xs truncate">{asset.alt_text || asset.filename}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#D51519] mt-0.5">
                {asset.collection.replaceAll("_"," ")} • {asset.bundled ? "local asset" : "uploaded"}
              </p>
            </div>
          </button>
        ))}
      </div>
      {!visible.length && <p>No photos match this search.</p>}
      <dialog ref={dialog} aria-labelledby="media-title" onCancel={e => { if (busy) e.preventDefault(); }}
        onClose={() => setFile(null)} className="m-auto max-h-[90dvh] w-[92vw] max-w-lg rounded-2xl border-2 border-black bg-[#FFF9E7] p-5 backdrop:bg-black/60">
        <div className="flex items-center justify-between mb-3">
          <h2 id="media-title" className="font-display text-2xl">{photo ? "MANAGE PHOTO" : "UPLOAD PHOTO"}</h2>
          <button aria-label="Close" disabled={busy} onClick={() => dialog.current?.close()} className="cursor-pointer"><X/></button>
        </div>
        {(photo || preview) && <img src={photo?.public_url || preview} alt={photo?.alt_text || "Preview"} className="h-36 w-full object-contain mb-3"/>}
        {!photo?.bundled && <form key={photo?.id ?? "new"} onSubmit={save} className="space-y-3 text-sm">
          {!photo && <>
            <input required aria-label="Image file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml"
              className={field} onChange={e => {setFile(e.target.files?.[0] || null);setPreview("");setNotice("");}}/>
            <p className="text-xs">Uploads have a public URL. SVGs are saved as PNGs.</p>
          </>}
          <label className="block font-bold">Photo description
            <input name="alt" maxLength={180} defaultValue={photo?.alt_text || ""} className={field}/>
          </label>
          <label className="block font-bold">Collection
            <select name="collection" defaultValue={photo?.collection ?? "food"} className={field + " capitalize"}>
              {collections.map(c => <option key={c} value={c}>{c.replaceAll("_"," ")}</option>)}
            </select>
          </label>
          <button disabled={busy} className={button}>{photo ? "SAVE DETAILS" : "UPLOAD"}</button>
        </form>}
        {photo && <div className="space-y-3 mt-4 text-sm">
          <p className="text-xs break-words">{usedBy.length ? "Used by " + usedBy.map(t => t.label).join(", ") : "No menu or homepage assignments."}</p>
          <label className="block font-bold">Use photo for
            <select className={field} value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="">Choose a destination</option>
              {Object.entries(groups).map(([table,label]) => <optgroup key={table} label={label}>
                {targets.map((t,i) => t.table === table && <option value={i} key={i}>{t.label}</option>)}
              </optgroup>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button className={button} disabled={busy || !target || target.url === photo.public_url} onClick={assign}>
              {target?.url ? "REPLACE PHOTO" : "USE PHOTO"}
            </button>
            <button type="button" className="text-xs font-bold underline cursor-pointer" onClick={async () => {
              try {
                await navigator.clipboard.writeText(new URL(photo.public_url, window.location.href).href);
                setNotice("Photo URL copied.");
              } catch { setNotice("Clipboard unavailable. " + photo.public_url); }
            }}>Copy URL</button>
          </div>
        </div>}
        <p role="status" className="mt-3 text-sm font-bold break-words">{busy ? "Saving…" : notice}</p>
      </dialog>
    </div>
  );
}
