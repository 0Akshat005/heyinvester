import * as dotenv from 'dotenv';
dotenv.config({ path: '.env' });

const run = async () => {
    try {
        console.log("Checking hero slides seed...");
        const { db } = await import('@/db');
        const { heroSlides } = await import('@/db/schema');

        const existing = await db.select({ id: heroSlides.id }).from(heroSlides).limit(1);
        if (existing.length > 0) {
            console.log("Hero slides already exist; skipping seed.");
            process.exit(0);
        }

        const defaultImages = [
            '/hero_slider/slider1-v2.jpg',
            '/hero_slider/slider2-v2.jpg',
            '/hero_slider/slider3.jpg',
            '/hero_slider/slider4.jpg',
            '/hero_slider/slider5.jpg'
        ];

        const slidesToInsert = defaultImages.map((src, index) => ({
            desktopImageUrl: src,
            desktopImagePublicId: 'local',
            mobileImageUrl: src,
            mobileImagePublicId: 'local',
            heading: '',
            subheading: '',
            ctaLabel: '',
            ctaUrl: '',
            active: true,
            sortOrder: index + 1
        }));

        await db.insert(heroSlides).values(slidesToInsert);

        console.log("✅ Successfully seeded 5 hero slides.");
    } catch (e) {
        console.error("Error during execution:", e);
        process.exit(1);
    }
    process.exit(0);
};

run();
