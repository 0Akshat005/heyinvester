import { auth } from "@/lib/auth";
import { isDatabaseConfigured } from "@/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const reqHeaders = await headers();
    let session = null;
    if (isDatabaseConfigured()) {
        try {
            session = await auth.api.getSession({ headers: reqHeaders });
        } catch {
            session = null;
        }
    }

    if (!session?.user) {
        redirect("/admin/login");
    }

    return (
        <AdminShell user={{ name: session.user.name || "Admin", email: session.user.email || "" }}>
            {children}
        </AdminShell>
    );
}

