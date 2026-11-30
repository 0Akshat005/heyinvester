import * as dotenv from 'dotenv';
import { eq } from 'drizzle-orm';

dotenv.config({ path: '.env' });

const seedAdmin = async () => {
    const email = process.env.ADMIN_EMAIL?.trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin seed.");
        process.exit(0);
    }

    try {
        const { db } = await import('@/db');
        const { adminUsers } = await import('@/db/schema');
        const existing = await db
            .select({ id: adminUsers.id })
            .from(adminUsers)
            .where(eq(adminUsers.email, email))
            .limit(1);

        if (existing.length > 0) {
            console.log(`Admin user already exists (${email}); skipping.`);
            process.exit(0);
        }

        const { auth } = await import('@/lib/auth');
        console.log(`Creating admin user: ${email}`);

        await auth.api.signUpEmail({
            body: {
                email,
                password,
                name: "Admin User",
            }
        });

        console.log("Admin user created successfully!");
    } catch (error) {
        console.error("Failed to create admin user:", error);
        process.exit(1);
    }

    process.exit(0);
};

seedAdmin();
