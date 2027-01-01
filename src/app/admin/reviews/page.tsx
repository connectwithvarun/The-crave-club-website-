import { requireAdminPage } from "@/lib/auth";
import React from "react";
import { getAdminList } from "@/lib/admin-data";
import { ReviewsManager } from "@/components/admin/ReviewsManager";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  await requireAdminPage("/admin/reviews");
  const reviews = await getAdminList("reviews");
  return <ReviewsManager initialReviews={reviews} />;
}
