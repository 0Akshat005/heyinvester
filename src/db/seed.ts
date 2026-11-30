import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import * as dotenv from 'dotenv';
import { eq, or, ilike, and, asc } from 'drizzle-orm';

dotenv.config({ path: '.env' });

const runSeed = async () => {
    if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL is not defined');
    }

    const sql = neon(process.env.DATABASE_URL);
    const db = drizzle(sql, { schema });
    const { createProjectRecord, updateProjectRecord } = await import('@/lib/project-mutations');

    console.log('Seeding projects...');

    const projectsToSeed = [
        {
            name: "Nagpur Marina",
            slug: "nagpur-marina",
            shortDescription: "Premium plots in Nagpur.",
            description: "Premium residential plots in Nagpur.",
            location: "Nagpur",
            corridor: "Nagpur",
            projectType: "residential" as const,
            status: "available" as const,
            pricePerSqft: "₹5,400",
            reraNumber: "PP1190002502095",
            published: true,
            isFeatured: true,
            displayOrder: 1,
            plotSizes: ["1250", "1798"]
        },
        {
            name: "Saraswati Nagari 8",
            slug: "saraswati-nagari-8",
            shortDescription: "Residential plots in Mouza-Lava.",
            description: "NMRDA & RL Approved residential plots in Mouza-Lava.",
            location: "Mouza-Lava",
            corridor: "Mouza-Lava",
            projectType: "residential" as const,
            status: "available" as const,
            pricePerSqft: "₹2,000",
            reraNumber: "P50500056182",
            nmrdaApproved: true,
            rlApproved: true,
            published: true,
            isFeatured: true,
            displayOrder: 2,
            plotSizes: ["1000", "1200", "1500"]
        },
        {
            name: "Saraswati Nagari 9",
            slug: "saraswati-nagari-9",
            shortDescription: "Commercial + Residential plots in Godhani.",
            description: "Commercial and residential plots in Godhani.",
            location: "Godhani",
            corridor: "Godhani",
            projectType: "residential_commercial" as const,
            status: "available" as const,
            pricePerSqft: "₹2,250",
            reraNumber: "P50500056134",
            published: true,
            isFeatured: true,
            displayOrder: 3,
            plotSizes: ["1000", "1500", "2000"]
        }
    ];

    for (const p of projectsToSeed) {
        // check if exists
        const existing = await db.select().from(schema.projects).where(eq(schema.projects.slug, p.slug));
        if (existing.length === 0) {
            const [insertedProject] = await db.insert(schema.projects).values({
                name: p.name,
                slug: p.slug,
                shortDescription: p.shortDescription,
                description: p.description,
                location: p.location,
                corridor: p.corridor,
                projectType: p.projectType,
                status: p.status,
                pricePerSqft: p.pricePerSqft,
                reraNumber: p.reraNumber,
                nmrdaApproved: p.nmrdaApproved,
                rlApproved: p.rlApproved,
                published: p.published,
                isFeatured: p.isFeatured,
                displayOrder: p.displayOrder,
            }).returning();

            for (let i = 0; i < p.plotSizes.length; i++) {
                await db.insert(schema.projectPlotSizes).values({
                    projectId: insertedProject.id,
                    sizeSqFt: p.plotSizes[i],
                    sortOrder: i
                });
            }
            console.log(`Seeded: ${p.name}`);
        } else {
            console.log(`Already exists: ${p.name}`);
        }
    }

    // Upsert Upcoming Project: NIT / RL PLOTS – Dhabha, Nagpur using the shared validated project creation/update mechanism
    const nitRlPlotsPayload = {
        name: "NIT / RL PLOTS",
        slug: "nit-rl-plots-dhabha",
        shortDescription:
            "Residential layout plots at Dhabha, Nagpur (approx. 1,153 to 4,892 sq. ft.) at a special rate of ₹3,500/- per sq. ft. Limited plots available — invest today, build your dream tomorrow.",
        description:
            "NIT / RL Plots at Dhabha, Nagpur, Maharashtra offers residential layout plots ranging from approximately 1,153 sq. ft. to 4,892 sq. ft. at a special rate of ₹3,500/- per sq. ft. Limited plots available — book your plot today. For more details and site visit, contact us. Invest today, build your dream tomorrow.",
        location: "Dhabha, Nagpur, Maharashtra",
        corridor: "Dhabha, Nagpur",
        projectType: "residential" as const,
        status: "coming_soon" as const,
        pricePerSqft: "₹3,500",
        startingPrice: null,
        reraNumber: null,
        loanPercentage: "Bank Finance Available",
        nmrdaApproved: false,
        rlApproved: true,
        titleClear: false,
        published: true,
        isFeatured: false,
        displayOrder: 1,
        layoutImageUrl: "/PROPERTY/nit-rl-dhabha-layout.jpg",
        layoutImagePublicId: null,
        plotSizes: [
            {
                sizeSqFt: "1,153 – 4,892",
                label: "Approximately 1,153 Sq. Ft. to 4,892 Sq. Ft.",
            },
        ],
        amenities: [
            { name: "Bank Finance Available" },
            { name: "9.00 Mtr. Wide Roads" },
            { name: "Water Line" },
            { name: "Electricity with DP & Transformer" },
            { name: "Storm Water Line" },
            { name: "Sewer Line" },
            { name: "Street Lights" },
            { name: "Footpath" },
            { name: "Open Space" },
            { name: "Garden Pathway" },
        ],
        locationAdvantages: [
            { landmark: "Center Point School", distance: "Short driving distance", travelTime: "Study" },
            { landmark: "Sandipani School", distance: "Short driving distance", travelTime: "Study" },
            { landmark: "Delhi Public School", distance: "Short driving distance", travelTime: "Study" },
            { landmark: "8+ Other Schools", distance: "Within a short driving distance", travelTime: "Study" },
            { landmark: "Civil Lines", distance: "Less than 10 minutes away", travelTime: "Work" },
            { landmark: "Wadi", distance: "Less than 10 minutes away", travelTime: "Work" },
            { landmark: "Hingna MIDC", distance: "Less than 10 minutes away", travelTime: "Work" },
            { landmark: "Futala Lake", distance: "Around 10 minutes away", travelTime: "Unwind" },
            { landmark: "Gorewada Park", distance: "Around 10 minutes away", travelTime: "Unwind" },
            { landmark: "Seminary Hills", distance: "Around 10 minutes away", travelTime: "Unwind" },
            { landmark: "Bio-Diversity Park", distance: "Around 10 minutes away", travelTime: "Unwind" },
        ],
    };

    const existingNit = await db
        .select()
        .from(schema.projects)
        .where(
            or(
                eq(schema.projects.slug, nitRlPlotsPayload.slug),
                ilike(schema.projects.location, "%Dhabha%"),
                ilike(schema.projects.name, "%NIT%")
            )
        )
        .limit(1);

    if (existingNit.length > 0) {
        const current = existingNit[0];
        const existingGallery = await db
            .select()
            .from(schema.projectImages)
            .where(and(eq(schema.projectImages.projectId, current.id), eq(schema.projectImages.imageType, "gallery")))
            .orderBy(asc(schema.projectImages.sortOrder));

        if (current.layoutImageUrl && current.layoutImageUrl !== nitRlPlotsPayload.layoutImageUrl) {
            console.log(`Replacing existing layout image "${current.layoutImageUrl}" with "${nitRlPlotsPayload.layoutImageUrl}"`);
            if (current.layoutImagePublicId) {
                const { deleteFromCloudinary } = await import('@/lib/cloudinary');
                await deleteFromCloudinary(current.layoutImagePublicId);
            }
        }

        await updateProjectRecord(current.id, {
            ...nitRlPlotsPayload,
            slug: current.slug || nitRlPlotsPayload.slug,
            coverImageUrl: current.coverImageUrl,
            coverImagePublicId: current.coverImagePublicId,
            galleryImages: existingGallery.map((img) => ({
                id: img.id,
                url: img.imageUrl,
                publicId: img.cloudinaryPublicId,
            })),
        });
        console.log(`Updated existing upcoming project: ${nitRlPlotsPayload.name} (id: ${current.id})`);
    } else {
        await createProjectRecord(nitRlPlotsPayload);
        console.log(`Created upcoming project: ${nitRlPlotsPayload.name}`);
    }

    // Upsert Project: DEVAKI NAGARI 2 (Mouza Hingna, Nagpur) — completely separate project from Dhabha
    const devakiNagari2Payload = {
        name: "DEVAKI NAGARI 2",
        slug: "devaki-nagari-2",
        shortDescription:
            "Residential plotted development at KH No. 375, Mouza Hingna, Nagpur comprising 30 plots with 9.00 Mtr. internal roads, 582.291 Sq. M. open space, and MahaRERA registration PP1190002502781.",
        description:
            "DEVAKI NAGARI 2 is a residential plotted development situated at KH No. 375, Mouza Hingna, Taluka Hingna, District Nagpur, Maharashtra – 441110 (Quality Project By M/s Dream Home Realities; Venture With & Project Developed By Royal Rise Realtors). Registered under MahaRERA (Reg. No. PP1190002502781, dated 13 March 2026, valid through 31 December 2028), the layout comprises 30 residential plots with 582.291 Sq. M. open space and 9.00 Mtr. wide internal roads. Bank finance up to 90% is indicated across SBI, UBI, ICICI, HDFC, Axis, IDBI Bank and other lenders, subject to bank eligibility and lender approval.",
        location: "KH No. 375, Mouza Hingna, Taluka Hingna, District Nagpur, Maharashtra – 441110",
        corridor: "Hingna",
        projectType: "residential" as const,
        status: "available" as const,
        pricePerSqft: "Price on Request",
        startingPrice: null,
        reraNumber: "PP1190002502781",
        loanPercentage: "Up to 90% Bank Finance (Subject to bank eligibility & lender approval)",
        nmrdaApproved: false,
        rlApproved: false,
        titleClear: false,
        published: true,
        isFeatured: true,
        displayOrder: 4,
        coverImageUrl: "/PROPERTY/devaki-nagari-2-cover.jpg",
        coverImagePublicId: null,
        layoutImageUrl: "/PROPERTY/devaki-nagari-2-layout-2d.jpg",
        layoutImagePublicId: null,
        locationImageUrl: "/PROPERTY/devaki-nagari-2-location-map.jpg",
        locationImagePublicId: "static_devaki_nagari_2_location_map",
        plotSizes: [
            { sizeSqFt: "1374.83", label: "Plot 1 | 127.726 Sq. Mt." },
            { sizeSqFt: "1398.92", label: "Plot 2 | 129.964 Sq. Mt." },
            { sizeSqFt: "1423.00", label: "Plot 3 | 132.201 Sq. Mt." },
            { sizeSqFt: "1447.09", label: "Plot 4 | 134.439 Sq. Mt." },
            { sizeSqFt: "1471.17", label: "Plot 5 | 136.676 Sq. Mt." },
            { sizeSqFt: "1495.26", label: "Plot 6 | 138.914 Sq. Mt." },
            { sizeSqFt: "1519.34", label: "Plot 7 | 141.151 Sq. Mt." },
            { sizeSqFt: "1543.43", label: "Plot 8 | 143.389 Sq. Mt." },
            { sizeSqFt: "2441.02", label: "Plot 9 | 226.778 Sq. Mt." },
            { sizeSqFt: "1155.66", label: "Plot 10 | 107.364 Sq. Mt." },
            { sizeSqFt: "1037.08", label: "Plot 11 | 96.348 Sq. Mt." },
            { sizeSqFt: "1035.82", label: "Plot 12 | 96.231 Sq. Mt." },
            { sizeSqFt: "1034.55", label: "Plot 13 | 96.113 Sq. Mt." },
            { sizeSqFt: "1033.27", label: "Plot 14 | 95.994 Sq. Mt." },
            { sizeSqFt: "1150.14", label: "Plot 15 | 106.852 Sq. Mt." },
            { sizeSqFt: "1325.08", label: "Plot 16 | 123.104 Sq. Mt." },
            { sizeSqFt: "1033.25", label: "Plot 17 | 95.992 Sq. Mt." },
            { sizeSqFt: "1033.25", label: "Plot 18 | 95.992 Sq. Mt." },
            { sizeSqFt: "1033.25", label: "Plot 19 | 95.992 Sq. Mt." },
            { sizeSqFt: "1033.25", label: "Plot 20 | 95.992 Sq. Mt." },
            { sizeSqFt: "1149.42", label: "Plot 21 | 106.785 Sq. Mt." },
            { sizeSqFt: "1328.82", label: "Plot 22 | 123.451 Sq. Mt." },
            { sizeSqFt: "1061.17", label: "Plot 23 | 98.586 Sq. Mt." },
            { sizeSqFt: "1064.50", label: "Plot 24 | 98.895 Sq. Mt." },
            { sizeSqFt: "1067.83", label: "Plot 25 | 99.205 Sq. Mt." },
            { sizeSqFt: "1071.15", label: "Plot 26 | 99.513 Sq. Mt." },
            { sizeSqFt: "1304.70", label: "Plot 27 | 121.211 Sq. Mt." },
            { sizeSqFt: "1387.30", label: "Plot 28 | 128.884 Sq. Mt." },
            { sizeSqFt: "2477.26", label: "Plot 29 | 230.145 Sq. Mt." },
            { sizeSqFt: "2208.27", label: "Plot 30 | 205.155 Sq. Mt." },
        ],
        amenities: [
            { name: "Cement Road" },
            { name: "Street Lights" },
            { name: "Sewage Line" },
            { name: "Drainage Line" },
            { name: "Electricity" },
            { name: "Water Supply" },
            { name: "Garden" },
            { name: "Plantation" },
            { name: "Open Space" },
        ],
        locationAdvantages: [
            { landmark: "RERA Project Name", distance: "DEVAKI NAGARI 2", travelTime: "RERA Details" },
            { landmark: "Registration Number", distance: "PP1190002502781", travelTime: "RERA Details" },
            { landmark: "Registration Date", distance: "13 March 2026", travelTime: "RERA Details" },
            { landmark: "Registration Validity", distance: "31 December 2028", travelTime: "RERA Details" },
            { landmark: "Quality Project By", distance: "M/s Dream Home Realities", travelTime: "RERA Details" },
            { landmark: "Venture With & Developed By", distance: "Royal Rise Realtors", travelTime: "RERA Details" },
            { landmark: "Sanctioned Plots (RERA Annexure)", distance: "30 Plots (Net Plot Area: 3728.61 Sq. M.)", travelTime: "RERA Details" },
            { landmark: "Total Plots", distance: "30", travelTime: "Layout Specs" },
            { landmark: "Open Space", distance: "582.291 Sq. M.", travelTime: "Layout Specs" },
            { landmark: "Internal Roads", distance: "9.00 Mtr. Wide", travelTime: "Layout Specs" },
            { landmark: "Approach Road", distance: "90 Mtr. Wide (9M marked on 2D Plan)", travelTime: "Layout Specs" },
            { landmark: "Development Type", distance: "Residential Plotted Development", travelTime: "Layout Specs" },
            {
                landmark: "90% Bank Finance Available",
                distance: "SBI, UBI, ICICI, HDFC, Axis, IDBI Bank & others (Subject to bank eligibility and lender approval)",
                travelTime: "Financing",
            },
            { landmark: "Outer Ring Road", distance: "Direct corridor access (Brochure Map)", travelTime: "Location Landmarks" },
            { landmark: "Hingna Bus Stop & Tahsil Office", distance: "Hingna locality (Brochure Map)", travelTime: "Location Landmarks" },
            { landmark: "YCCE College & D-Mart", distance: "Hingna Road corridor (Brochure Map)", travelTime: "Location Landmarks" },
            { landmark: "Sukali & Khadka Village", distance: "Adjacent villages (Brochure Map)", travelTime: "Location Landmarks" },
            { landmark: "Samruddhi Circle", distance: "Towards Samruddhi Circle (Brochure Map)", travelTime: "Location Landmarks" },
        ],
        documents: [
            {
                title: "MahaRERA Registration Certificate (Form 'C' — PP1190002502781)",
                documentType: "rera_certificate",
                fileUrl: "/documents/devaki-nagari-2-rera-certificate.pdf",
                cloudinaryPublicId: "static_devaki_nagari_2_rera_certificate",
                verified: true,
            },
            {
                title: "DEVAKI NAGARI 2 — Official Brochure & 2D Layout Plan",
                documentType: "brochure",
                fileUrl: "/documents/devaki-nagari-2-brochure.pdf",
                cloudinaryPublicId: "static_devaki_nagari_2_brochure",
                verified: true,
            },
        ],
    };

    const existingDevaki = await db
        .select()
        .from(schema.projects)
        .where(
            or(
                eq(schema.projects.slug, devakiNagari2Payload.slug),
                eq(schema.projects.reraNumber, "PP1190002502781"),
                ilike(schema.projects.name, "%DEVAKI NAGARI 2%"),
                ilike(schema.projects.name, "%DEVAKI NAGRI 2%")
            )
        )
        .limit(1);

    if (existingDevaki.length > 0) {
        const current = existingDevaki[0];
        const existingGallery = await db
            .select()
            .from(schema.projectImages)
            .where(and(eq(schema.projectImages.projectId, current.id), eq(schema.projectImages.imageType, "gallery")))
            .orderBy(asc(schema.projectImages.sortOrder));

        const { deleteFromCloudinary } = await import('@/lib/cloudinary');
        if (current.coverImagePublicId && current.coverImageUrl !== devakiNagari2Payload.coverImageUrl) {
            await deleteFromCloudinary(current.coverImagePublicId);
        }
        if (current.layoutImagePublicId && current.layoutImageUrl !== devakiNagari2Payload.layoutImageUrl) {
            await deleteFromCloudinary(current.layoutImagePublicId);
        }

        await updateProjectRecord(current.id, {
            ...devakiNagari2Payload,
            slug: current.slug || devakiNagari2Payload.slug,
            galleryImages: existingGallery.map((img) => ({
                id: img.id,
                url: img.imageUrl,
                publicId: img.cloudinaryPublicId,
            })),
        });
        console.log(`Updated existing project: ${devakiNagari2Payload.name} (id: ${current.id})`);
    } else {
        await createProjectRecord(devakiNagari2Payload);
        console.log(`Created project: ${devakiNagari2Payload.name}`);
    }

    // Seed global settings
    const existingSettings = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, "global"));
    if (existingSettings.length === 0) {
        await db.insert(schema.siteSettings).values({
            id: "global",
            phone: "+91 93256 50256",
            email: "info@heyinvestor.in",
            address: "103 Ghatate Building, WHC Road, Nr. Law College Sq., Nagpur",
            mahaReraNumber: "A50500037507"
        });
        console.log("Seeded global settings");
    }

    console.log('Seeding complete');
    process.exit(0);
};

runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
