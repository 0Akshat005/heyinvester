import { db } from "@/db";
import {
  projects,
  projectPlotSizes,
  projectAmenities,
  projectLocationAdvantages,
  projectImages,
  projectDocuments,
} from "@/db/schema";
import { projectSchema } from "@/schemas/project";
import { eq, and, ne } from "drizzle-orm";
import { uploadToCloudinary, deleteFromCloudinary } from "@/lib/cloudinary";
import { z } from "zod";

export type ProjectMutationInput = z.input<typeof projectSchema>;

function throwSlugError(slug: string, existingName?: string): never {
  if (existingName) {
    throw new Error(
      `The URL Slug "${slug}" is already taken by project "${existingName}". Please change the URL Slug in Section 1 (e.g. ${slug}-new).`
    );
  }
  throw new Error(`The URL Slug "${slug}" is already in use. Please enter a different URL Slug.`);
}

function handleDbError(dbError: any, slug: string, fallbackMsg: string): never {
  const cause = dbError?.cause || dbError;
  if (
    cause?.code === "23505" ||
    cause?.constraint === "projects_slug_unique" ||
    String(cause?.detail).includes("slug") ||
    String(cause?.message).includes("unique constraint") ||
    String(dbError?.message).includes("projects_slug_unique")
  ) {
    throwSlugError(slug);
  }
  const errorDetail = cause?.detail || cause?.message || fallbackMsg;
  if (typeof errorDetail === "string" && errorDetail.startsWith("Failed query:")) {
    throw new Error("Database transaction could not be completed. Please check all required fields.");
  }
  throw new Error(errorDetail);
}

async function replaceChildRelations(
  projectId: string,
  validatedData: z.infer<typeof projectSchema>,
  options: { replaceAll?: boolean } = {}
) {
  const { replaceAll = false } = options;

  if (replaceAll) {
    await db.delete(projectPlotSizes).where(eq(projectPlotSizes.projectId, projectId));
  }
  if (validatedData.plotSizes?.length) {
    await db.insert(projectPlotSizes).values(
      validatedData.plotSizes.map((size, index) => ({
        projectId,
        sizeSqFt: size.sizeSqFt,
        label: size.label,
        sortOrder: index,
      }))
    );
  }

  if (replaceAll) {
    await db.delete(projectAmenities).where(eq(projectAmenities.projectId, projectId));
  }
  if (validatedData.amenities?.length) {
    await db.insert(projectAmenities).values(
      validatedData.amenities.map((amenity, index) => ({
        projectId,
        name: amenity.name,
        icon: amenity.icon,
        sortOrder: index,
      }))
    );
  }

  if (replaceAll) {
    await db.delete(projectLocationAdvantages).where(eq(projectLocationAdvantages.projectId, projectId));
  }
  if (validatedData.locationAdvantages?.length) {
    await db.insert(projectLocationAdvantages).values(
      validatedData.locationAdvantages.map((adv, index) => ({
        projectId,
        landmark: adv.landmark,
        distance: adv.distance,
        travelTime: adv.travelTime,
        sortOrder: index,
      }))
    );
  }

  if (replaceAll) {
    await db
      .delete(projectImages)
      .where(and(eq(projectImages.projectId, projectId), eq(projectImages.imageType, "gallery")));
  }

  const validGalleryImages =
    validatedData.galleryImages?.filter(
      (img): img is { id?: string | null; url: string; publicId?: string | null } => Boolean(img.url)
    ) || [];

  if (validGalleryImages.length) {
    await db.insert(projectImages).values(
      validGalleryImages.map((img, index) => ({
        projectId,
        imageUrl: img.url,
        cloudinaryPublicId: img.publicId || `img_${index}`,
        imageType: "gallery" as const,
        sortOrder: index,
      }))
    );
  }

  if (validatedData.galleryImagesBase64?.length) {
    const startIndex = validGalleryImages.length;
    const uploadPromises = validatedData.galleryImagesBase64.map(async (base64, idx) => {
      const upload = await uploadToCloudinary(
        base64,
        `hey-investor/projects/${validatedData.slug}/gallery`
      );
      return {
        projectId,
        imageUrl: upload.url,
        cloudinaryPublicId: upload.public_id,
        imageType: "gallery" as const,
        sortOrder: startIndex + idx,
      };
    });

    const newImages = await Promise.all(uploadPromises);
    if (newImages.length) {
      await db.insert(projectImages).values(newImages);
    }
  }

  // Location Map Image (stored in project_images with imageType = 'location')
  if (validatedData.locationImageBase64 || validatedData.locationImageUrl !== undefined) {
    const existingLocationImgs = await db
      .select()
      .from(projectImages)
      .where(and(eq(projectImages.projectId, projectId), eq(projectImages.imageType, "location")));

    let locUrl = validatedData.locationImageUrl || null;
    let locPublicId = validatedData.locationImagePublicId || null;

    if (validatedData.locationImageBase64) {
      const upload = await uploadToCloudinary(
        validatedData.locationImageBase64,
        `hey-investor/projects/${validatedData.slug}/location`
      );
      locUrl = upload.url;
      locPublicId = upload.public_id;
    }

    if (existingLocationImgs.length > 0) {
      for (const prevImg of existingLocationImgs) {
        if (prevImg.cloudinaryPublicId && prevImg.cloudinaryPublicId !== locPublicId) {
          await deleteFromCloudinary(prevImg.cloudinaryPublicId);
        }
      }
      await db
        .delete(projectImages)
        .where(and(eq(projectImages.projectId, projectId), eq(projectImages.imageType, "location")));
    }

    if (locUrl) {
      await db.insert(projectImages).values({
        projectId,
        imageUrl: locUrl,
        cloudinaryPublicId: locPublicId || `static_${validatedData.slug}_location_map`,
        altText: `${validatedData.name} Location Map`,
        imageType: "location" as const,
        sortOrder: 0,
      });
    }
  }

  // Official Project Documents (PDF brochures, RERA certificates, etc.)
  if (validatedData.documents !== undefined) {
    const existingDocs = await db
      .select()
      .from(projectDocuments)
      .where(eq(projectDocuments.projectId, projectId));

    const docsInput = validatedData.documents || [];
    const uploadedDocs: {
      projectId: string;
      title: string;
      documentType: string | null;
      fileUrl: string;
      cloudinaryPublicId: string;
      verified: boolean;
      sortOrder: number;
    }[] = [];

    for (let index = 0; index < docsInput.length; index++) {
      const doc = docsInput[index];
      let fileUrl = doc.fileUrl || "";
      let cloudinaryPublicId = doc.cloudinaryPublicId || "";

      if (doc.fileBase64) {
        const upload = await uploadToCloudinary(
          doc.fileBase64,
          `hey-investor/projects/${validatedData.slug}/documents`
        );
        fileUrl = upload.url;
        cloudinaryPublicId = upload.public_id;
      }

      if (fileUrl) {
        uploadedDocs.push({
          projectId,
          title: doc.title,
          documentType: doc.documentType || "other",
          fileUrl,
          cloudinaryPublicId: cloudinaryPublicId || `static_${validatedData.slug}_doc_${index}`,
          verified: Boolean(doc.verified),
          sortOrder: index,
        });
      }
    }

    const retainedIds = new Set(uploadedDocs.map((d) => d.cloudinaryPublicId));
    for (const oldDoc of existingDocs) {
      if (oldDoc.cloudinaryPublicId && !retainedIds.has(oldDoc.cloudinaryPublicId)) {
        await deleteFromCloudinary(oldDoc.cloudinaryPublicId, "raw");
      }
    }

    await db.delete(projectDocuments).where(eq(projectDocuments.projectId, projectId));
    if (uploadedDocs.length > 0) {
      await db.insert(projectDocuments).values(uploadedDocs);
    }
  }
}

export async function createProjectRecord(data: ProjectMutationInput) {
  const validatedData = projectSchema.parse(data);

  const existing = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(eq(projects.slug, validatedData.slug));

  if (existing.length > 0) {
    throwSlugError(validatedData.slug, existing[0].name);
  }

  let coverImageUrl = validatedData.coverImageUrl || null;
  let coverImagePublicId = validatedData.coverImagePublicId || null;
  if (validatedData.coverImageBase64) {
    const upload = await uploadToCloudinary(
      validatedData.coverImageBase64,
      `hey-investor/projects/${validatedData.slug}/cover`
    );
    coverImageUrl = upload.url;
    coverImagePublicId = upload.public_id;
  }

  let layoutImageUrl = validatedData.layoutImageUrl || null;
  let layoutImagePublicId = validatedData.layoutImagePublicId || null;
  if (validatedData.layoutImageBase64) {
    const upload = await uploadToCloudinary(
      validatedData.layoutImageBase64,
      `hey-investor/projects/${validatedData.slug}/layout`
    );
    layoutImageUrl = upload.url;
    layoutImagePublicId = upload.public_id;
  }

  let newProject;
  try {
    const [inserted] = await db
      .insert(projects)
      .values({
        name: validatedData.name,
        slug: validatedData.slug,
        shortDescription: validatedData.shortDescription,
        description: validatedData.description,
        location: validatedData.location,
        corridor: validatedData.corridor,
        projectType: validatedData.projectType,
        status: validatedData.status,
        pricePerSqft: validatedData.pricePerSqft,
        startingPrice: validatedData.startingPrice,
        reraNumber: validatedData.reraNumber,
        loanPercentage: validatedData.loanPercentage,
        nmrdaApproved: validatedData.nmrdaApproved,
        rlApproved: validatedData.rlApproved,
        titleClear: validatedData.titleClear,
        published: validatedData.published,
        isFeatured: validatedData.isFeatured,
        displayOrder: validatedData.displayOrder,
        latitude: validatedData.latitude,
        longitude: validatedData.longitude,
        coverImageUrl,
        coverImagePublicId,
        layoutImageUrl,
        layoutImagePublicId,
      })
      .returning();
    newProject = inserted;
  } catch (dbError: any) {
    handleDbError(dbError, validatedData.slug, "Failed to save project to database");
  }

  await replaceChildRelations(newProject.id, validatedData, { replaceAll: false });
  return newProject;
}

export async function updateProjectRecord(id: string, data: ProjectMutationInput) {
  const validatedData = projectSchema.parse(data);

  const [existingProject] = await db.select().from(projects).where(eq(projects.id, id));
  if (!existingProject) throw new Error("Project not found");

  let coverImageUrl =
    validatedData.coverImageUrl !== undefined
      ? validatedData.coverImageUrl
      : existingProject.coverImageUrl;
  let coverImagePublicId =
    validatedData.coverImagePublicId !== undefined
      ? validatedData.coverImagePublicId
      : existingProject.coverImagePublicId;

  if (validatedData.coverImageBase64) {
    const upload = await uploadToCloudinary(
      validatedData.coverImageBase64,
      `hey-investor/projects/${validatedData.slug}/cover`
    );
    coverImageUrl = upload.url;
    coverImagePublicId = upload.public_id;

    if (existingProject.coverImagePublicId) {
      await deleteFromCloudinary(existingProject.coverImagePublicId);
    }
  }

  let layoutImageUrl =
    validatedData.layoutImageUrl !== undefined
      ? validatedData.layoutImageUrl
      : existingProject.layoutImageUrl;
  let layoutImagePublicId =
    validatedData.layoutImagePublicId !== undefined
      ? validatedData.layoutImagePublicId
      : existingProject.layoutImagePublicId;

  if (validatedData.layoutImageBase64) {
    const upload = await uploadToCloudinary(
      validatedData.layoutImageBase64,
      `hey-investor/projects/${validatedData.slug}/layout`
    );
    layoutImageUrl = upload.url;
    layoutImagePublicId = upload.public_id;

    if (existingProject.layoutImagePublicId) {
      await deleteFromCloudinary(existingProject.layoutImagePublicId);
    }
  } else if (validatedData.layoutImageUrl === null && existingProject.layoutImagePublicId) {
    await deleteFromCloudinary(existingProject.layoutImagePublicId);
  }

  const existingWithSlug = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(and(eq(projects.slug, validatedData.slug), ne(projects.id, id)));

  if (existingWithSlug.length > 0) {
    throwSlugError(validatedData.slug, existingWithSlug[0].name);
  }

  try {
    await db
      .update(projects)
      .set({
        name: validatedData.name,
        slug: validatedData.slug,
        shortDescription: validatedData.shortDescription,
        description: validatedData.description,
        location: validatedData.location,
        corridor: validatedData.corridor,
        projectType: validatedData.projectType,
        status: validatedData.status,
        pricePerSqft: validatedData.pricePerSqft,
        startingPrice: validatedData.startingPrice,
        reraNumber: validatedData.reraNumber,
        loanPercentage: validatedData.loanPercentage,
        nmrdaApproved: validatedData.nmrdaApproved,
        rlApproved: validatedData.rlApproved,
        titleClear: validatedData.titleClear,
        published: validatedData.published,
        isFeatured: validatedData.isFeatured,
        displayOrder: validatedData.displayOrder,
        latitude:
          validatedData.latitude !== undefined
            ? validatedData.latitude
            : existingProject.latitude,
        longitude:
          validatedData.longitude !== undefined
            ? validatedData.longitude
            : existingProject.longitude,
        coverImageUrl,
        coverImagePublicId,
        layoutImageUrl,
        layoutImagePublicId,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));
  } catch (dbError: any) {
    handleDbError(dbError, validatedData.slug, "Failed to update project in database");
  }

  await replaceChildRelations(id, validatedData, { replaceAll: true });

  return { previousSlug: existingProject.slug, slug: validatedData.slug };
}
