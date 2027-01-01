import { requireAdminPage } from "@/lib/auth";
import { currentPublication } from "@/lib/pdf-publication";
import React from "react";
import { PdfMenuStudioClient } from "@/components/admin/PdfMenuStudioClient";

export default async function AdminPdfMenuPage() {
  await requireAdminPage("/admin/pdf-menu");
  const publication = await currentPublication().catch(() => null);
  return <PdfMenuStudioClient publication={publication} />;
}
