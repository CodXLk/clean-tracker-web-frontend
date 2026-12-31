import type { LucideIcon } from "lucide-react";
import {
    Building2,
    Blocks,
    HeartPulse,
    Stethoscope,
    Pill,
    GraduationCap,
    Car,
    Factory,
    Truck,
    UtensilsCrossed,
    ShoppingBag,
    HeartHandshake,
} from "lucide-react";

export interface Industry {
    /** Also the anchor on /industries and the photo's file name — see lib/marketing/industry-photos.ts. */
    slug: string;
    name: string;
    icon: LucideIcon;
    description: string;
    /** What cleaning needs to get right in this sector. */
    priorities: string[];
    /** Slugs from marketing-services.ts, most relevant first. */
    services: string[];
}

/** The sectors Primeway genuinely services — shown on Home and /industries. */
export const INDUSTRIES: Industry[] = [
    {
        slug: "commercial",
        name: "Commercial",
        icon: Building2,
        description: "Offices, shared workspaces and commercial buildings that need to look their best for staff, tenants and clients every day.",
        priorities: ["Desks, meeting rooms and reception", "Kitchens and washrooms", "Visits outside business hours"],
        services: ["regular-commercial-cleaning", "carpet-vacuum-cleaning", "commercial-window-cleaning"],
    },
    {
        slug: "medical-centres",
        name: "Medical Centres",
        icon: Stethoscope,
        description: "GP clinics and specialist rooms where careful cleaning helps protect patients and gives them confidence in your care.",
        priorities: ["Consulting and treatment rooms", "High-touch surface disinfection", "Waiting areas and reception"],
        services: ["medical-centre-cleaning", "deep-cleaning", "hygiene-services-and-consumables"],
    },
    {
        slug: "childcare",
        name: "Childcare Centres",
        icon: Blocks,
        description: "Childcare and early learning settings that need fresh, healthy rooms ready before the first family arrives.",
        priorities: ["Play areas, rugs and low surfaces", "Washrooms and change areas", "Staff with Working with Children Checks"],
        services: ["childcare-centre-cleaning", "carpet-vacuum-cleaning", "deep-cleaning"],
    },
    {
        slug: "health-services",
        name: "Health Services",
        icon: HeartPulse,
        description: "Day procedure, imaging, dental and allied health facilities that rely on a consistent, well-documented cleaning routine.",
        priorities: ["Clinical floors and equipment surrounds", "Colour-coded cleaning equipment", "Work planned around procedures"],
        services: ["medical-centre-cleaning", "floor-scrubbing-strip-and-seal", "hygiene-services-and-consumables"],
    },
    {
        slug: "education",
        name: "Education",
        icon: GraduationCap,
        description: "Schools, colleges and training facilities that need clean, comfortable spaces ready before the first class arrives.",
        priorities: ["Classrooms and shared touchpoints", "Busy washrooms and corridors", "Staff with Working with Children Checks"],
        services: ["regular-commercial-cleaning", "floor-scrubbing-strip-and-seal", "deep-cleaning"],
    },
    {
        slug: "pharmaceutical",
        name: "Pharmaceutical",
        icon: Pill,
        description: "Pharmaceutical workplaces that depend on consistent, documented cleaning in their offices, amenities and shared areas.",
        priorities: ["Agreed, documented cleaning scope", "Dust control on floors and surfaces", "Controlled use of chemicals"],
        services: ["deep-cleaning", "hygiene-services-and-consumables", "floor-scrubbing-strip-and-seal"],
    },
    {
        slug: "automotive",
        name: "Automotive",
        icon: Car,
        description: "Showrooms, service centres and workshops where spotless glass and grease-free floors shape how customers see you.",
        priorities: ["Showroom floors and glass", "Customer lounges and offices", "Forecourt and hardstand washing"],
        services: ["pressure-cleaning-and-building-soft-washes", "commercial-window-cleaning", "floor-scrubbing-strip-and-seal"],
    },
    {
        slug: "manufacturing",
        name: "Manufacturing",
        icon: Factory,
        description: "Plants and production sites that rely on clean amenities, offices and walkways to keep people safe and work moving.",
        priorities: ["Safe, clean walkways", "Lunchrooms, amenities and offices", "Work planned around shifts"],
        services: ["floor-scrubbing-strip-and-seal", "pressure-cleaning-and-building-soft-washes", "deep-cleaning"],
    },
    {
        slug: "logistics",
        name: "Logistics",
        icon: Truck,
        description: "Warehouses and distribution centres with constant traffic, large floor areas and tight operating windows.",
        priorities: ["Dust and debris on large floors", "Loading areas and hardstands", "Driver and staff amenities"],
        services: ["floor-scrubbing-strip-and-seal", "pressure-cleaning-and-building-soft-washes", "regular-commercial-cleaning"],
    },
    {
        slug: "hospitality",
        name: "Hospitality",
        icon: UtensilsCrossed,
        description: "Hotels, venues, cafes and restaurants where guests notice every detail, from the entrance to the washrooms.",
        priorities: ["Guest and dining areas", "Benches and front-of-house kitchens", "Turnarounds between services"],
        services: ["regular-commercial-cleaning", "hygiene-services-and-consumables", "carpet-vacuum-cleaning"],
    },
    {
        slug: "retail",
        name: "Retail",
        icon: ShoppingBag,
        description: "Stores and shopping centres that need clear glass, clean floors and a welcoming entrance before the doors open.",
        priorities: ["Shopfront glass and entry doors", "High-traffic floors", "Cleaning before or after trading"],
        services: ["commercial-window-cleaning", "floor-scrubbing-strip-and-seal", "regular-commercial-cleaning"],
    },
    {
        slug: "retirement-and-aged-care",
        name: "Retirement & Aged Care",
        icon: HeartHandshake,
        description: "Residential communities where hygiene matters every day, and where our team works with patience and respect.",
        priorities: ["Handrails and shared touchpoints", "Lounges, dining rooms and washrooms", "Quiet, considerate scheduling"],
        services: ["deep-cleaning", "hygiene-services-and-consumables", "carpet-vacuum-cleaning"],
    },
];
