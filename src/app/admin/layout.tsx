import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";

export const metadata = {
  title: "Admin Studio",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // Login route renders cleanly without shell chrome
  if (!session) {
    return <>{children}</>;
  }

  return (
    <AdminShell
      email={session.email}
      fullName={session.fullName}
      roles={session.roles}
      isConfigured
    >
      {children}
    </AdminShell>
  );
}
