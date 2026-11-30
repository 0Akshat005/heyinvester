import { db, isDatabaseConfigured } from "@/db";
import { projects } from "@/db/schema";
import { desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import ProjectsManager from "@/components/admin/ProjectsManager";

export const dynamic = "force-dynamic";

export default async function ProjectsAdminPage() {
    if (!isDatabaseConfigured()) {
        redirect("/admin/login");
    }

    const allProjects = await db
        .select()
        .from(projects)
        .orderBy(desc(projects.displayOrder), desc(projects.createdAt));

    return <ProjectsManager projects={allProjects} />;
}

