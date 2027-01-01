"use client";

import { useConfirmation } from "@/components/brand/Confirmation";

import React, { useRef, useState } from "react";
import { Download, FileText, Upload, RotateCcw, CheckCircle2 } from "lucide-react";
import { publishMenu } from "@/app/admin/pdf-menu/actions";
import { defaultPdfName, isMenuPdf, maxPdfSize, type MenuPublication } from "@/lib/pdf-menu";
import { createClient } from "@/lib/supabase/client";

export function PdfMenuStudioClient({ publication }: { publication: MenuPublication | null }) {
  const { ask, confirmation } = useConfirmation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);


  const showNotice = (type: "ok" | "err", msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 6000);
  };

  const publish = async (file: File | null) => {
    if (!publication || uploading) return;
    setNotice(null);
    try {
      let path: string | null = null;
      if (file) {
        if (file.size > maxPdfSize || !(await isMenuPdf(file))) {
          showNotice("err", "Please choose a valid PDF file up to 8 MB.");
          return;
        }
        if (!(await ask({
          icon: "pdf", title: "Publish menu PDF?", action: "Publish PDF",
          message: <><strong>{file.name}</strong> will replace the current menu preview and download for all visitors.</>,
        }))) return;
        setUploading(true);
        path = "menus/" + crypto.randomUUID() + ".pdf";
        const storage = createClient().storage.from("crave-media");
        const { error } = await storage.upload(path, await file.arrayBuffer(), {
          contentType: "application/pdf", upsert: false,
        });
        if (error) {
          showNotice("err", "Upload failed. The published menu has not changed.");
          return;
        }
      } else if (!(await ask({
        icon: "restore", title: "Switch to auto PDF?", action: "Use auto PDF",
        message: "Visitors will see the menu generated from your current items and prices. Your uploaded PDF will stay in storage.",
      }))) return;

      if (!file) setUploading(true);
      const error = await publishMenu(publication.version, path, file?.name ?? defaultPdfName);
      if (error) {
        showNotice("err", error);
        // Only remove this attempt's new file on a confirmed rejection.
        if (path) await createClient().storage.from("crave-media").remove([path]);
        return;
      }
      showNotice("ok", file ? "Custom PDF published for all visitors." : "Automatic PDF restored for all visitors.");
    } catch {
      showNotice("err", "Could not confirm publication. Refresh to check the current menu.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void publish(file);
  };

  const activePreviewUrl = "/api/menu-pdf?inline=1&studio=1&v=" + (publication?.version ?? 0);
  const activeDownloadUrl = "/api/menu-pdf";
  const activeDownloadName = publication?.filename ?? defaultPdfName;

  return (
    <div className="space-y-6">
      {confirmation}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">PDF MENU STUDIO</h1>
          <p className="text-sm text-[#000000]/70">
            Preview and download the live 6-page A4 menu PDF — or upload your own custom PDF file to publish it for all visitors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading || !publication}
            onClick={() => fileInputRef.current?.click()}
            className="font-display inline-flex items-center gap-2 bg-[#000000] text-[#FFF9E7] hover:bg-[#D51519] px-5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {uploading ? "PUBLISHING..." : "UPLOAD PDF FILE"}
          </button>

          <a
            href={activeDownloadUrl}
            download={activeDownloadName}
            className="font-display inline-flex items-center gap-2 bg-[#D51519] text-[#FFF9E7] hover:bg-[#000000] px-5 py-2.5 rounded-xl text-sm transition-colors"
          >
            <Download className="w-4 h-4" /> DOWNLOAD {activeDownloadName}
          </a>

          {publication?.path && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => void publish(null)}
              className="inline-flex items-center gap-1.5 border-2 border-[#000000] bg-white hover:bg-[#FFF9E7] px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Auto PDF
            </button>
          )}
        </div>
      </div>

      {!publication && <p role="alert">Could not load the published menu. Refresh before publishing.</p>}
      {notice && (
        <div
          className={`p-3.5 rounded-xl border-2 text-xs font-bold flex items-center gap-2 ${
            notice.type === "ok"
              ? "bg-green-50 border-green-700 text-green-900"
              : "bg-[#D51519] border-[#000000] text-[#FFF9E7]"
          }`}
        >
          {notice.type === "ok" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{notice.msg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border-2 border-[#000000] overflow-hidden">
        <div className="bg-[#000000] text-[#FFF9E7] px-4 py-2.5 flex items-center justify-between gap-2 font-display text-sm">
          <div className="flex items-center gap-2 truncate">
            <FileText className="w-4 h-4 text-[#D51519] shrink-0" />
            <span className="truncate">
              LIVE A4 PREVIEW — {activeDownloadName}
            </span>
          </div>
          <span className="font-sans text-[10px] font-extrabold uppercase tracking-widest bg-[#D51519] px-2.5 py-0.5 rounded-full shrink-0">
            {!publication ? "UNAVAILABLE" : publication.path ? "CUSTOM UPLOAD" : "AUTO-GENERATED"}
          </span>
        </div>
        <iframe
          key={activePreviewUrl}
          src={activePreviewUrl}
          title="PDF Menu Studio Live Preview"
          className="w-full h-[720px] bg-white"
        />
      </div>
    </div>
  );
}
