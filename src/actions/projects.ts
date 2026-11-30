'use server';

import { db } from "@/db";
import { projects, projectImages, projectDocuments } from "@/db/schema";
import { eq, asc, and, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { createProjectRecord, updateProjectRecord } from "@/lib/project-mutations";

async function requireAdmin() {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
        throw new Error("Unauthorized");
    }
}

export async function createProject(data: any) {
    await requireAdmin();
    const newProject = await createProjectRecord(data);

    revalidatePath("/admin");
    revalidatePath("/admin/projects");
    revalidatePath("/projects");
    revalidatePath(`/projects/${newProject.slug}`);
    revalidatePath("/");

    return newProject;
}

export async function deleteProject(id: string) {
    await requireAdmin();

    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    if (!project) throw new Error("Project not found");

    if (project.coverImagePublicId) {
        await deleteFromCloudinary(project.coverImagePublicId);
    }
    if (project.layoutImagePublicId) {
        await deleteFromCloudinary(project.layoutImagePublicId);
    }

    const allImages = await db.select().from(projectImages).where(eq(projectImages.projectId, id));
    for (const image of allImages) {
        await deleteFromCloudinary(image.cloudinaryPublicId);
    }

    const allDocs = await db.select().from(projectDocuments).where(eq(projectDocuments.projectId, id));
    for (const doc of allDocs) {
        await deleteFromCloudinary(doc.cloudinaryPublicId);
    }

    await db.delete(projects).where(eq(projects.id, id));

    revalidatePath("/admin");
    revalidatePath("/admin/projects");
    revalidatePath("/projects");
    revalidatePath(`/projects/${project.slug}`);
    revalidatePath("/");
}

export async function updateProject(id: string, data: any) {
    await requireAdmin();
    const { previousSlug, slug } = await updateProjectRecord(id, data);

    revalidatePath("/admin");
    revalidatePath("/admin/projects");
    revalidatePath("/projects");
    revalidatePath(`/projects/${slug}`);
    if (previousSlug && previousSlug !== slug) {
        revalidatePath(`/projects/${previousSlug}`);
    }
    revalidatePath("/");
}

export async function getProjectsList() {
    return await db
        .select({
            id: projects.id,
            slug: projects.slug,
            name: projects.name,
            location: projects.location,
            status: projects.status
        })
        .from(projects)
        .where(and(eq(projects.published, true), ne(projects.status, "inactive")))
        .orderBy(asc(projects.displayOrder));
}
