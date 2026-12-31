import type { LucideIcon } from "lucide-react";
import { AppWindow, Blocks, BrushCleaning, Building2, Layers, Sparkles, SprayCan, Stethoscope, Wind } from "lucide-react";
import type { FaqItem } from "./faq";

export interface ServiceDefinition {
    slug: string;
    name: string;
    /** Card/teaser copy — one sentence. */
    shortDescription: string;
    /** Service page intro paragraph. */
    description: string;
    /** Unique per-page <meta name="description">. */
    metaDescription: string;
    icon: LucideIcon;
    /**
     * Only used when the slideshow folder has no photo for this service. The real photo comes from
     * /public/images/marketing/home/slideshow — see lib/marketing/service-photos.ts.
     */
    fallbackPhoto: string;
    /** Shape of the slideshow photo, so the service page can frame it without cutting people off. */
    photoShape: "landscape" | "portrait" | "square";
    /** CSS object-position keeping the subject in view wherever the photo is cropped. */
    photoFocus: string;
    /**
     * Slideshow cards that name a task instead of the service. A photo file named after one of these shows that
     * title and description, and still links to this service.
     */
    slides?: { name: string; description: string }[];
    /** Service page body copy. */
    overview: string[];
    /** "What's included" bullets — the first three also appear on the /services card. */
    included: string[];
    benefits: { title: string; description: string }[];
    idealFor: string[];
    faqs: FaqItem[];
}

/** The services Primeway offers, each with at least one slideshow photo — single source of truth for footer, home slider, contact form, /services and /services/[slug]. */
export const SERVICES: ServiceDefinition[] = [
    {
        slug: "regular-commercial-cleaning",
        name: "Regular Commercial Cleaning",
        shortDescription: "Scheduled cleaning programs designed for offices, education, retail, and commercial facilities across Australia.",
        description:
            "Dependable day-to-day cleaning for offices, retail spaces and shared facilities, set to a schedule that fits your operating hours and your budget.",
        metaDescription:
            "Regular commercial cleaning across Australia from Primeway Property Services. Scheduled office and facility cleaning tailored to your operating hours.",
        icon: Building2,
        fallbackPhoto: "/images/marketing/about/boardroom-table-cleaning.webp",
        photoShape: "landscape",
        photoFocus: "18% 38%",
        overview: [
            "A workplace that is cleaned consistently feels better to work in and makes a stronger impression on the people who visit it. Our regular cleaning programs take care of the everyday essentials, from desks and meeting rooms to kitchens and washrooms, so your team can stay focused on their own work.",
            "We start with your floor plan, hours and priorities, then agree on a clear scope of what is cleaned and how often. The same vetted crew returns to your site, and supervisors check the results through regular audits and digital inspections.",
        ],
        included: [
            "Daily, weekly or custom-frequency visits",
            "Desks, meeting rooms and common areas",
            "Kitchens, breakrooms and washrooms",
            "Vacuuming and mopping of all floor areas",
            "Rubbish removal and consumable restocking",
            "A consistent crew assigned to your site",
        ],
        benefits: [
            { title: "Consistent standards", description: "An agreed scope and a familiar crew mean the same result on every visit." },
            { title: "Minimal disruption", description: "Visits are planned before, after or around your business hours." },
            { title: "Clear accountability", description: "One point of contact for scheduling, feedback and service requests." },
        ],
        idealFor: ["Offices", "Retail stores", "Schools & education", "Medical centres", "Shared workspaces"],
        faqs: [
            {
                question: "How often should our workplace be cleaned?",
                answer:
                    "It depends on headcount, foot traffic and how your spaces are used. Busy offices often choose daily visits, while smaller sites may only need two or three a week. We recommend a frequency after reviewing your site.",
            },
            {
                question: "Can you clean outside business hours?",
                answer: "Yes. Most regular cleaning is scheduled before or after hours, or overnight, so it doesn't interrupt your operations.",
            },
            {
                question: "Can we change the scope later?",
                answer: "Yes. Your scope and frequency can be adjusted as your headcount, layout or requirements change.",
            },
        ],
    },
    {
        slug: "pressure-cleaning-and-building-soft-washes",
        name: "Pressure Cleaning & Building Soft Washes",
        shortDescription: "Exterior pressure cleaning and soft washing to keep building facades, walkways and car parks presentable.",
        description:
            "Restore the outside of your property with pressure cleaning for hard surfaces and gentle soft washing for facades, signage and painted finishes.",
        metaDescription:
            "Exterior pressure cleaning and building soft washing for commercial facades, walkways and car parks in Australia. Request a free quote from Primeway.",
        icon: Wind,
        fallbackPhoto: "/images/marketing/services/gallery-pressure-cleaning-and-building-soft-washes.jpg",
        photoShape: "square",
        photoFocus: "50% 18%",
        overview: [
            "Your building's exterior is the first thing customers and tenants see. Dirt, mould, algae and traffic film build up gradually, and can leave a well-maintained property looking tired and walkways slippery.",
            "We match the method to the surface. Concrete, paving and car parks can take higher pressure, while render, cladding, painted walls and signage are soft washed at low pressure with suitable cleaning solutions, so grime lifts away without damaging the finish.",
        ],
        included: [
            "Building facade and cladding soft washing",
            "Walkway, paving and entryway pressure cleaning",
            "Car park and loading area cleaning",
            "Signage and awning cleaning",
            "Low-pressure technique for sensitive surfaces",
            "Work areas signed and separated from foot traffic",
        ],
        benefits: [
            { title: "Stronger street appeal", description: "Clean facades and entrances present your business at its best." },
            { title: "Safer walkways", description: "Removing algae and grime helps reduce slip hazards outdoors." },
            { title: "Surface-safe methods", description: "Pressure and products are chosen to suit each material." },
        ],
        idealFor: ["Office buildings", "Shopping centres", "Warehouses", "Strata properties", "Schools"],
        faqs: [
            {
                question: "What is the difference between pressure cleaning and soft washing?",
                answer:
                    "Pressure cleaning uses high-pressure water for hard, durable surfaces such as concrete. Soft washing uses low pressure and a cleaning solution, which suits render, cladding and painted surfaces that high pressure could damage.",
            },
            {
                question: "How often should a building exterior be washed?",
                answer:
                    "Many commercial properties benefit from an annual wash. Sites near busy roads, trees or the coast may need it more often. We can advise after inspecting your building.",
            },
            {
                question: "Will the work affect access to our site?",
                answer: "We plan the work in stages, outside busy periods where possible, so entrances and parking stay available.",
            },
        ],
    },
    {
        slug: "carpet-vacuum-cleaning",
        name: "Carpet Vacuum Cleaning",
        shortDescription:
            "Commercial-grade carpet vacuum cleaning that lifts embedded dirt, dust and allergens and extends carpet life.",
        description:
            "Thorough commercial vacuuming with HEPA-filtered backpack and upright machines that lifts dirt, grit, dust and allergens from carpeted offices and common areas.",
        metaDescription:
            "Commercial carpet vacuum cleaning with HEPA-filtered equipment for offices and facilities across Australia from Primeway Property Services.",
        icon: BrushCleaning,
        fallbackPhoto: "/images/marketing/home/service-carpet-vacuum.jpg",
        photoShape: "portrait",
        photoFocus: "45% 12%",
        overview: [
            "Most of the soil in a commercial carpet is dry grit carried in on shoes. Left in place, it wears down the fibres underfoot and dulls high-traffic areas long before the carpet should need replacing. Regular, methodical vacuuming is the most effective way to prevent that.",
            "Our team uses commercial backpack and upright vacuums with HEPA filtration, which capture fine dust instead of returning it to the air. We work under desks, along edges and through walkways, giving extra passes to the areas that need them most.",
        ],
        included: [
            "HEPA-filtered backpack and upright vacuums",
            "Edges, corners and under-desk areas",
            "Extra passes on high-traffic walkways",
            "Removal of embedded dirt, dust and grit",
            "Dry process with no drying time",
            "One-off, periodic or part of your regular clean",
        ],
        benefits: [
            { title: "Longer carpet life", description: "Removing abrasive grit slows down fibre wear in busy areas." },
            { title: "Fresher indoor air", description: "HEPA filtration traps fine dust and common allergens." },
            { title: "No downtime", description: "A dry process means rooms are ready to use straight away." },
        ],
        idealFor: ["Carpeted offices", "Meeting rooms", "Hotels & venues", "Schools", "Common areas"],
        faqs: [
            {
                question: "How often should office carpet be vacuumed?",
                answer:
                    "Entrances, corridors and other busy areas are best vacuumed daily. Lower-traffic offices and meeting rooms may only need it two or three times a week.",
            },
            {
                question: "Is vacuuming disruptive during work hours?",
                answer: "We usually vacuum outside business hours. If daytime cleaning suits you better, we plan around meetings and quiet areas.",
            },
            {
                question: "Do you move furniture?",
                answer:
                    "We clean around and beneath accessible furniture such as chairs and desks. If you need heavier items moved, let us know when you request a quote.",
            },
        ],
    },
    {
        slug: "commercial-window-cleaning",
        name: "Commercial Window Cleaning",
        shortDescription: "Internal and external window cleaning solutions, including high-access cleaning for commercial properties.",
        description:
            "Streak-free glass inside and out, from entry doors and office partitions to external windows, for brighter spaces and a better first impression.",
        metaDescription:
            "Commercial window and glass cleaning for offices and facilities across Australia from Primeway Property Services.",
        icon: AppWindow,
        fallbackPhoto: "/images/marketing/about/glass-door-cleaning.webp",
        photoShape: "portrait",
        photoFocus: "50% 15%",
        overview: [
            "Fingerprints on an entry door or a film of dust on office windows are small details that visitors notice. Clean glass lets in more natural light and signals that the rest of the building is looked after too.",
            "We clean internal partitions, doors, frames and external windows with professional equipment, and plan any work at height around safe access methods. The service can run on its own schedule or be combined with your regular cleaning program.",
        ],
        included: [
            "Entry doors and glass touchpoints",
            "Internal partitions and meeting room glass",
            "External and high-access window cleaning",
            "Frames, sills and tracks wiped down",
            "Streak-free, professional-grade equipment",
            "Bundled with regular or deep cleaning visits",
        ],
        benefits: [
            { title: "Brighter workspaces", description: "Clear glass lets more natural light reach your team." },
            { title: "Polished first impressions", description: "Spotless entrances and shopfronts welcome every visitor." },
            { title: "Safety planned in", description: "Access methods are assessed for each site before work begins." },
        ],
        idealFor: ["Office buildings", "Retail shopfronts", "Showrooms", "Medical centres", "Hospitality venues"],
        faqs: [
            {
                question: "How often should commercial windows be cleaned?",
                answer:
                    "Entry doors and shopfronts often need weekly attention, while external windows are commonly cleaned monthly or quarterly depending on their location and exposure.",
            },
            {
                question: "Do you clean both sides of the glass?",
                answer: "Yes. We can clean internal glass, external glass or both, and we confirm this in your quote.",
            },
            {
                question: "Can you reach high windows?",
                answer: "Yes, we offer high-access window cleaning. We assess the building first to choose a safe and suitable access method.",
            },
        ],
    },
    {
        slug: "floor-scrubbing-strip-and-seal",
        name: "Floor Scrubbing, Strip & Seal",
        shortDescription: "Professional hard floor care, stripping, sealing, and machine scrubbing to restore and protect commercial flooring.",
        description:
            "Bring worn hard floors back to life with machine scrubbing, stripping and fresh protective sealing that keeps them presentable for longer.",
        metaDescription: "Commercial floor scrubbing, stripping and sealing across Australia from Primeway Property Services.",
        icon: Layers,
        fallbackPhoto: "/images/marketing/home/blog-hard-floor-scrubbing.webp",
        photoShape: "portrait",
        photoFocus: "55% 42%",
        overview: [
            "Hard floors rely on their protective finish. As that finish scratches and traps dirt, mopping stops making a visible difference and the floor itself begins to wear.",
            "We assess your flooring and recommend the right treatment. Sometimes a machine scrub is enough. When the old finish is worn or discoloured, we strip it back, clean the surface and apply new protective coats, then suggest a maintenance plan to extend the result.",
        ],
        included: [
            "Machine scrubbing of hard floors",
            "Removal of old, worn floor finish",
            "Fresh protective sealing",
            "Edges and corners detailed",
            "Staged work to keep access routes open",
            "Ongoing floor maintenance advice",
        ],
        benefits: [
            { title: "Restored appearance", description: "Embedded grime and dull, scratched finish are removed." },
            { title: "Longer floor life", description: "Protective coats take the wear instead of the floor beneath." },
            { title: "Easier daily cleaning", description: "Sealed floors resist soiling and are simpler to maintain." },
        ],
        idealFor: ["Retail stores", "Schools", "Healthcare facilities", "Warehouses", "Office foyers"],
        faqs: [
            {
                question: "How do we know if our floor needs a strip and seal?",
                answer:
                    "Common signs are yellowing, scratches, dull traffic lanes or a floor that still looks dirty after mopping. We can inspect the floor and tell you whether a scrub or a full strip and seal is needed.",
            },
            {
                question: "How long before we can walk on the floor?",
                answer:
                    "Drying time depends on the product, number of coats and ventilation. We confirm timing in advance and usually work after hours or over a weekend.",
            },
            {
                question: "Which floor types can be sealed?",
                answer: "Vinyl, linoleum and many other resilient or hard floors are suitable. We check your flooring type before recommending a finish.",
            },
        ],
    },
    {
        slug: "deep-cleaning",
        name: "Deep Cleaning Services",
        shortDescription:
            "Comprehensive deep cleaning solutions tailored to maintain high standards of hygiene across commercial and industrial spaces.",
        description:
            "Intensive, detailed cleaning for the build-up that routine visits don't reach, including hospital-grade disinfection of high-touch surfaces where it's required.",
        metaDescription:
            "Commercial deep cleaning and hospital-grade disinfection of high-touch surfaces for facilities across Australia from Primeway Property Services.",
        icon: Sparkles,
        fallbackPhoto: "/images/marketing/home/blog-infection-control-disinfecting.jpg",
        photoShape: "landscape",
        photoFocus: "62% 45%",
        overview: [
            "Even a well-kept workplace collects dust and grime in the places daily cleaning isn't designed to cover, such as vents, skirting, fixtures, handrails and the areas behind furniture. A periodic deep clean resets the standard across your whole facility.",
            "Where hygiene is critical, we clean surfaces first and then apply hospital-grade disinfectant to high-touch points and shared amenities. That makes the service well suited to healthcare, aged care, childcare and other settings where infection control matters.",
        ],
        included: [
            "Detailed cleaning beyond the regular scope",
            "Handrails, switches and high-touch points",
            "Hospital-grade disinfection where required",
            "Vents, skirting and hard-to-reach surfaces",
            "Kitchens, amenities and shared equipment",
            "One-off or scheduled periodically",
        ],
        benefits: [
            { title: "A healthier environment", description: "Targets the build-up and touchpoints where germs can linger." },
            { title: "A fresh baseline", description: "Makes regular cleaning more effective from that point on." },
            { title: "Fits your calendar", description: "Planned around shutdowns, inspections, events or move-ins." },
        ],
        idealFor: ["Healthcare", "Aged care", "Childcare", "Offices", "Industrial sites"],
        faqs: [
            {
                question: "How is a deep clean different from regular cleaning?",
                answer:
                    "Regular cleaning maintains the areas used every day. A deep clean adds detailed work on surfaces, fixtures and hard-to-reach areas that aren't part of a routine visit.",
            },
            {
                question: "Do you provide hospital-grade disinfecting?",
                answer:
                    "Yes. It is available as part of our deep cleaning service for high-touch surfaces, shared amenities and higher-risk environments.",
            },
            {
                question: "How often should we book a deep clean?",
                answer:
                    "Many workplaces schedule one every three to six months. Healthcare, childcare and high-traffic sites usually need it more often.",
            },
        ],
    },
    {
        slug: "hygiene-services-and-consumables",
        name: "Hygiene Services & Consumables",
        shortDescription: "Complete hygiene management, washroom solutions, and ongoing supply of eco-friendly consumables for your facility.",
        description:
            "Clean surfaces, well-managed washrooms and a reliable supply of eco-friendly consumables, handled by one team so nothing runs out.",
        metaDescription: "Workplace and washroom hygiene services with eco-friendly consumable supply for commercial facilities in Australia.",
        icon: SprayCan,
        fallbackPhoto: "/images/marketing/about/office-kitchen-cleaning.webp",
        photoShape: "landscape",
        photoFocus: "66% 30%",
        overview: [
            "Good hygiene depends on the basics being right every day: sanitised shared surfaces, clean washrooms, and soap and paper products that are always available. Managing that across several suppliers takes time your team could spend elsewhere.",
            "We bring it together in one service. Our cleaners sanitise desks, tables and touchpoints, look after your washrooms, and monitor and restock consumables alongside your regular clean, with eco-friendly options available.",
        ],
        included: [
            "Sanitising of desks, tables and touchpoints",
            "Washroom hygiene management",
            "Soap, sanitiser and paper product supply",
            "Eco-friendly consumable options",
            "Stock checks and scheduled restocking",
            "Delivered alongside your regular clean",
        ],
        benefits: [
            { title: "Never run out", description: "Stock is checked and topped up as part of your service." },
            { title: "One supplier", description: "Cleaning, hygiene and consumables managed together." },
            { title: "Lower-impact choices", description: "Eco-friendly products are available across the range." },
        ],
        idealFor: ["Offices", "Schools", "Healthcare", "Hospitality", "Gyms & venues"],
        faqs: [
            {
                question: "Which consumables can you supply?",
                answer: "We supply everyday washroom and hygiene essentials, including hand soap, sanitiser, toilet paper and paper towel.",
            },
            {
                question: "Can we use this service without regular cleaning?",
                answer: "It works best alongside a regular clean, but we're happy to discuss a standalone arrangement for your site.",
            },
            {
                question: "How do you decide how much stock we need?",
                answer: "We start with your headcount and usage, then adjust quantities as we see how quickly products are used.",
            },
        ],
    },
    {
        slug: "medical-centre-cleaning",
        name: "Medical Centre Cleaning",
        shortDescription: "Careful cleaning and disinfection for medical centres, clinics and treatment rooms, planned around your patients.",
        description:
            "Methodical cleaning and disinfection for consulting rooms, treatment areas and waiting rooms, carried out by cleaners who follow your infection control procedures.",
        metaDescription:
            "Medical centre and clinic cleaning across Australia. Hospital-grade disinfection of treatment rooms, waiting areas and touchpoints from Primeway.",
        icon: Stethoscope,
        fallbackPhoto: "/images/marketing/industries/medical-centres.webp",
        photoShape: "landscape",
        photoFocus: "80% 10%",
        slides: [
            {
                name: "Medical Equipment Disinfection",
                description: "Hospital-grade disinfection of lights, beds, trolleys and other approved equipment surfaces.",
            },
            {
                name: "Clinical Floor Disinfection",
                description: "Careful mopping and disinfection of treatment room floors, right up to beds and equipment.",
            },
        ],
        overview: [
            "Patients notice how clean a medical centre is before they meet a doctor. Behind that first impression, treatment beds, equipment surfaces, floors and door handles are touched all day, so they need a careful, repeatable cleaning routine.",
            "We agree on a scope for each room with your practice manager, including what our team should and shouldn't touch. Surfaces are cleaned first and then disinfected with hospital-grade products, using colour-coded equipment to keep clinical areas, washrooms and kitchens separate.",
        ],
        included: [
            "Consulting and treatment room cleaning",
            "Hospital-grade disinfection of touchpoints",
            "Clinical floor mopping",
            "Waiting rooms, reception and washrooms",
            "Colour-coded cloths and mops",
            "Visits outside consulting hours",
        ],
        benefits: [
            { title: "Supports infection control", description: "A clean-then-disinfect process focused on the surfaces people touch most." },
            { title: "Reassures patients", description: "Fresh, orderly rooms help people feel comfortable and cared for." },
            { title: "Clear records", description: "An agreed scope and digital inspections show what was done and when." },
        ],
        idealFor: ["GP clinics", "Specialist rooms", "Imaging clinics", "Dental practices", "Allied health"],
        faqs: [
            {
                question: "Do you clean medical equipment?",
                answer:
                    "We can wipe down the external surfaces you approve, such as lights, trolleys and beds. Clinical instruments and specialised equipment stay with your trained staff.",
            },
            {
                question: "Which disinfectants do you use?",
                answer:
                    "We use hospital-grade disinfectants suited to the surface and follow the contact time on the label. If your practice has preferred products, we can work with those.",
            },
            {
                question: "Can you clean while the clinic is open?",
                answer:
                    "Most cleaning is done before or after consulting hours. We can also arrange daytime visits for washrooms, waiting areas and spills.",
            },
        ],
    },
    {
        slug: "childcare-centre-cleaning",
        name: "Childcare Centre Cleaning",
        shortDescription: "Thorough, child-conscious cleaning for playrooms, sleep areas and washrooms, ready for the first drop-off.",
        description:
            "Clean, fresh and welcoming spaces for little ones, from play mats and carpets to tables and washrooms, looked after by cleaners with Working with Children Checks.",
        metaDescription:
            "Childcare centre and early learning cleaning across Australia by cleaners with Working with Children Checks. Playrooms, carpets, washrooms and more.",
        icon: Blocks,
        fallbackPhoto: "/images/marketing/industries/childcare.webp",
        photoShape: "landscape",
        photoFocus: "80% 45%",
        slides: [
            {
                name: "Child-Conscious Cleaning",
                description: "Thorough cleaning of play areas, rugs and low surfaces, planned around little ones.",
            },
        ],
        overview: [
            "Children play on the floor, share toys and touch everything, so a childcare centre gets dirty quickly and in places other workplaces don't. Rugs, low shelves, small tables and nappy change areas all need regular attention.",
            "We plan the work around your opening hours and room routines, choose eco-friendly products where they suit the task, and put furniture and play areas back the way your educators left them. All of our team members hold Working with Children Checks.",
        ],
        included: [
            "Playroom floors, rugs and carpets",
            "Tables, chairs and low shelving",
            "Washrooms and nappy change areas",
            "Door handles, gates and touchpoints",
            "Kitchens and staff rooms",
            "Visits before opening or after close",
        ],
        benefits: [
            { title: "Healthier rooms", description: "Regular attention to floors and shared surfaces helps limit the spread of germs." },
            { title: "Trusted people", description: "Every cleaner has a Police Check and a Working with Children Check." },
            { title: "Ready each morning", description: "Rooms are clean, dry and set up before families arrive." },
        ],
        idealFor: ["Childcare centres", "Kindergartens", "Early learning", "Preschools", "After-school care"],
        faqs: [
            {
                question: "Are your cleaners cleared to work around children?",
                answer: "Yes. All team members hold a Working with Children Check as well as a Police Check, and we verify their right to work.",
            },
            {
                question: "Are your products suitable for childcare centres?",
                answer:
                    "We choose eco-friendly products where they suit the task and store all chemicals away from children. Safety Data Sheets are available for everything we use.",
            },
            {
                question: "Do you clean toys?",
                answer:
                    "We can include hard, washable toys and play equipment in your scope. Let us know which items you'd like cleaned and how often.",
            },
        ],
    },
];

export function getServiceBySlug(slug: string): ServiceDefinition | undefined {
    return SERVICES.find((service) => service.slug === slug);
}
