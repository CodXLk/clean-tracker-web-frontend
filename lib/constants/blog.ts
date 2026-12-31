export interface BlogSection {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
}

export interface BlogPost {
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    /** ISO date string — matches the date shown next to each post in the Figma Home/Blog frames. */
    publishedAt: string;
    /** Path under /public. */
    photo: string;
    /** The service page this article supports — linked from the article footer for internal SEO linking. */
    relatedServiceSlug: string;
    keyTakeaways: string[];
    body: BlogSection[];
}

/**
 * Long-form articles. Content is general, factual guidance that references real Australian regulators
 * and standards — no invented statistics, client names or results. Have the team review technical
 * points against current regulator guidance before major edits.
 */
export const BLOG_POSTS: BlogPost[] = [
    {
        slug: "hospital-grade-infection-control-sanitisation-standards",
        title: "Hospital-Grade Infection Control: Sanitisation Standards in Healthcare Facilities",
        excerpt:
            "What hospital-grade disinfection actually involves, how it is regulated in Australia, and why the cleaning process matters as much as the product for healthcare and aged care facilities.",
        category: "Compliance",
        publishedAt: "2025-10-16",
        photo: "/images/marketing/home/blog-infection-control-disinfecting.jpg",
        relatedServiceSlug: "deep-cleaning",
        keyTakeaways: [
            "In Australia, hospital-grade disinfectants are regulated by the TGA and must be included on the ARTG.",
            "Disinfectants only work on surfaces that have been cleaned first — dirt and organic matter reduce their effectiveness.",
            "Contact (dwell) time, correct dilution and colour-coded equipment are as important as the product itself.",
            "High-touch surfaces need a documented, more frequent cleaning schedule than general areas.",
        ],
        body: [
            {
                heading: "Why infection control cleaning is different",
                paragraphs: [
                    "In most commercial buildings, cleaning is about presentation and general hygiene. In healthcare, aged care, childcare and pharmaceutical environments, cleaning is part of how a facility protects vulnerable people from infection. A surface that looks clean can still carry microorganisms, so the standard of work has to be based on a defined process rather than appearance alone.",
                    "That's why infection control cleaning is planned, documented and checked. The aim is to reduce the number of harmful microorganisms on surfaces to a safe level, consistently, every shift — not just when a surface looks dirty.",
                ],
            },
            {
                heading: "What “hospital-grade” actually means in Australia",
                paragraphs: [
                    "“Hospital-grade” is not a marketing term in Australia. Disinfectants making hospital-grade claims are regulated by the Therapeutic Goods Administration (TGA) and must be included on the Australian Register of Therapeutic Goods (ARTG). You can check a product by looking for its ARTG number on the label and searching it on the TGA website.",
                    "For facility managers, the practical takeaway is simple: ask your cleaning provider which disinfectants they use, confirm they are ARTG-included for the intended purpose, and make sure a current Safety Data Sheet (SDS) is available for every chemical brought on site.",
                ],
            },
            {
                heading: "Clean first, then disinfect",
                paragraphs: [
                    "One of the most common mistakes in infection control is applying disinfectant to a surface that hasn't been cleaned. Dust, grease, body fluids and other organic matter can shield microorganisms and reduce how well a disinfectant works. The Australian Guidelines for the Prevention and Control of Infection in Healthcare, published by the National Health and Medical Research Council (NHMRC), reinforce that cleaning is the foundation of environmental hygiene.",
                    "A reliable process removes soil with a detergent clean, then applies the disinfectant at the correct dilution and leaves it wet on the surface for the full contact time stated on the label. Wiping it off early is one of the easiest ways to undo the whole job.",
                ],
                bullets: [
                    "Detergent clean to remove visible soil and organic matter",
                    "Apply disinfectant at the manufacturer's stated dilution",
                    "Leave the surface wet for the full contact (dwell) time",
                    "Work from clean to dirty and from high to low areas",
                    "Change cloths and mop heads frequently to avoid spreading contamination",
                ],
            },
            {
                heading: "High-touch surfaces need extra attention",
                paragraphs: [
                    "Door handles, light switches, lift buttons, handrails, bed rails, call buttons, taps, shared keyboards and reception counters are touched constantly and are a common route for transmitting germs. These surfaces should have their own documented cleaning frequency, which is usually higher than for floors or low-touch areas.",
                    "In facilities with patients or residents who are unwell, the frequency often increases again, and the cleaning schedule should be agreed with the facility's infection control lead.",
                ],
            },
            {
                heading: "Colour-coded equipment prevents cross-contamination",
                paragraphs: [
                    "Using the same cloth in a bathroom and then a kitchen is one of the quickest ways to spread contamination. A documented colour-coding system — separate colours for washrooms, general areas, food preparation areas and clinical or isolation areas — keeps equipment where it belongs. Microfibre cloths and mops are widely used because they capture soil effectively and can be laundered at high temperatures between uses.",
                ],
            },
            {
                heading: "Training, documentation and verification",
                paragraphs: [
                    "Even the best products fail if the people using them aren't trained. Cleaners working in healthcare-type environments should understand infection control principles, correct use of personal protective equipment (PPE), chemical handling under the SDS, and the facility's own procedures for spills and isolation rooms.",
                    "Documentation closes the loop. Cleaning schedules, sign-off records and periodic inspections give the facility evidence that the work was done to the agreed standard — which matters during accreditation, audits and incident reviews.",
                ],
                bullets: [
                    "Written cleaning schedules for every area and surface type",
                    "Records of completed cleans and who completed them",
                    "Regular supervisor inspections with corrective actions",
                    "Current SDS for every chemical on site",
                ],
            },
            {
                heading: "How Primeway approaches hospital-grade disinfecting",
                paragraphs: [
                    "Hospital-grade disinfecting is available as part of our deep cleaning service. It is built around the process described above: a detergent clean first, ARTG-included disinfectants applied at the correct dilution and contact time, colour-coded microfibre equipment, and police-checked staff trained in safe chemical handling. Supervisors use digital inspections to verify the work and flag anything that needs attention.",
                    "If you manage a medical centre, aged care facility, childcare centre or laboratory and want to review your current cleaning program, our team can walk through your site and recommend a schedule that suits your risk profile.",
                ],
            },
        ],
    },
    {
        slug: "sustainable-workplaces-eco-friendly-cleaning-practices",
        title: "Sustainable Workplaces: Implementing Eco-Friendly Cleaning Practices",
        excerpt:
            "How commercial facilities can reduce their environmental footprint through smarter cleaning product choices, equipment and processes — without lowering hygiene standards.",
        category: "Sustainability",
        publishedAt: "2025-09-22",
        photo: "/images/marketing/home/blog-sustainable-office-cleaning.webp",
        relatedServiceSlug: "hygiene-services-and-consumables",
        keyTakeaways: [
            "Sustainable cleaning is about products, equipment and process — not just switching to a “green” label.",
            "Look for independent certification such as GECA rather than vague environmental claims.",
            "Concentrates with dosing control and reusable microfibre reduce chemical, water and packaging waste.",
            "Hygiene still comes first: disinfectants should be used where infection control requires them, not everywhere.",
        ],
        body: [
            {
                heading: "Why sustainable cleaning matters for your workplace",
                paragraphs: [
                    "Cleaning happens every day in every commercial building, so the products and methods used add up quickly — in chemical use, plastic packaging, water, energy and waste. Many organisations now report on their environmental performance, and tenants, staff and customers increasingly expect the buildings they use to be run responsibly.",
                    "There's also a health benefit. Many conventional cleaning products release volatile organic compounds (VOCs) and strong fragrances that affect indoor air quality. Choosing lower-impact products can make a building more comfortable for the people who spend their day inside it.",
                ],
            },
            {
                heading: "Choose products with credible certification",
                paragraphs: [
                    "Words like “natural”, “green” or “eco” on a label don't guarantee much on their own. The Australian Competition and Consumer Commission (ACCC) has published guidance for businesses on making environmental claims, and it expects those claims to be accurate and able to be substantiated.",
                    "A more reliable signal is independent, third-party certification. In Australia, Good Environmental Choice Australia (GECA) runs an ecolabel program that assesses products against published environmental and health criteria. When reviewing your cleaning provider's product list, ask which products are independently certified and request the supporting documentation.",
                ],
            },
            {
                heading: "Concentrates and dosing control reduce waste",
                paragraphs: [
                    "Ready-to-use spray bottles are convenient, but they mean shipping and packaging a lot of water. Concentrated products diluted on site through a dosing system cut packaging and transport, and — just as importantly — stop chemicals being over-used. Using more product than the label requires doesn't clean better; it leaves residue, wastes money and puts more chemical into the environment.",
                ],
                bullets: [
                    "Wall-mounted or portable dosing units for consistent dilution",
                    "Refillable, clearly labelled bottles instead of single-use containers",
                    "Fewer, multi-purpose products to simplify training and storage",
                ],
            },
            {
                heading: "Microfibre and better equipment",
                paragraphs: [
                    "Good equipment reduces the need for chemicals. Quality microfibre cloths and flat mops pick up fine dust and soil effectively and typically need far less water and product than traditional cotton mops and rags. They are laundered and reused rather than thrown away, and colour-coding them by area also supports hygiene.",
                    "Modern vacuum cleaners with HEPA filtration capture fine particles instead of blowing them back into the air, and battery-powered scrubbers can clean hard floors efficiently with controlled water use.",
                ],
            },
            {
                heading: "Consumables and waste",
                paragraphs: [
                    "Washroom consumables are one of the most visible parts of a building's footprint. Paper towel and toilet paper with recycled content, bulk soap systems instead of single-use cartridges, and correctly sized dispensers that reduce over-use all help. Your cleaning team can also support your building's waste program by keeping recycling streams separate and reporting contamination.",
                ],
            },
            {
                heading: "Don't trade hygiene for “green”",
                paragraphs: [
                    "Sustainable cleaning should never mean lower hygiene. In healthcare, aged care, childcare and food preparation areas, disinfection is sometimes essential, and the right approach is to use an appropriate hospital-grade disinfectant where the risk requires it — not to avoid disinfectants altogether. The goal is to apply the right product, in the right place, at the right dilution.",
                ],
            },
            {
                heading: "Building a greener cleaning program",
                paragraphs: [
                    "A practical starting point is to review what's currently used on your site, then agree on a plan with your cleaning provider. If your building is working towards ratings such as Green Star Performance or NABERS Indoor Environment, ask your provider for product information and records that support your reporting.",
                ],
                bullets: [
                    "Audit current products, SDSs and dilution practices",
                    "Prioritise independently certified, lower-impact products where suitable",
                    "Switch to concentrates with dosing control",
                    "Use colour-coded, reusable microfibre systems",
                    "Review washroom consumables and dispensers",
                    "Keep hospital-grade disinfection for areas that need it",
                ],
            },
            {
                heading: "How Primeway supports sustainable workplaces",
                paragraphs: [
                    "Primeway builds eco-friendly products and methods into every cleaning program, with Safety Data Sheets on file and staff trained in correct dilution and handling. Through our hygiene services we can also supply and manage lower-impact washroom consumables. Talk to our team about your sustainability goals and we'll recommend options that suit your facility.",
                ],
            },
        ],
    },
    {
        slug: "hard-floor-care-strip-and-seal-maintenance",
        title: "Hard Floor Care: Strip & Seal Maintenance for Commercial Properties",
        excerpt:
            "Why scheduled stripping, sealing and routine maintenance extend the life and appearance of commercial hard floors — and how to keep them safe underfoot.",
        category: "Facility Management",
        publishedAt: "2025-10-04",
        photo: "/images/marketing/home/blog-hard-floor-scrubbing.webp",
        relatedServiceSlug: "floor-scrubbing-strip-and-seal",
        keyTakeaways: [
            "Strip and seal removes worn, discoloured finish and replaces it with fresh protective coats.",
            "Daily dust control and neutral-pH cleaning dramatically extend the time between full strips.",
            "Scrub-and-recoat is a cheaper interim step when the base coats are still sound.",
            "Slip resistance must be managed — AS 4663 covers testing of existing pedestrian surfaces.",
        ],
        body: [
            {
                heading: "Why hard floors need a maintenance program",
                paragraphs: [
                    "Vinyl, linoleum, vinyl composition tile, rubber and sealed timber floors are common in offices, schools, healthcare and retail because they're durable and easy to clean. Most of them rely on a protective finish (often called a seal or polish) that takes the wear instead of the floor itself.",
                    "Over time that finish gets scratched, scuffed and dull, and dirt becomes trapped between layers. Without a planned maintenance program, floors look tired well before their time and eventually the flooring itself starts to wear — which is far more expensive to fix than maintaining the finish.",
                ],
            },
            {
                heading: "What is strip and seal?",
                paragraphs: [
                    "Strip and seal is the process of removing the old, worn finish completely and applying new protective coats. It restores appearance, removes embedded grime and discolouration, and gives the floor a fresh wear layer.",
                ],
                bullets: [
                    "Prepare the area: move furniture, sweep or dust mop, and set up signage and barriers",
                    "Apply a stripping solution and allow it to dwell so it breaks down the old finish",
                    "Agitate with a floor machine and remove the slurry with a wet vacuum",
                    "Rinse and neutralise so no stripper residue remains",
                    "Allow the floor to dry completely",
                    "Apply a sealer where required, then several thin, even coats of finish",
                    "Allow each coat to dry and the final coat to cure before heavy traffic returns",
                ],
            },
            {
                heading: "Between strips: daily and periodic care",
                paragraphs: [
                    "The single biggest factor in how long a floor finish lasts is daily care. Grit acts like sandpaper underfoot, so removing it quickly protects the finish. Using a neutral-pH cleaner avoids softening or dulling the coating, which harsher cleaners can do over time.",
                    "When the surface is worn but the base coats are still sound, a scrub and recoat — lightly scrubbing the top layer and applying fresh coats — restores appearance at a fraction of the time and cost of a full strip. A full strip is then only needed when finish build-up, yellowing or deep scratching can't be corrected any other way.",
                ],
                bullets: [
                    "Entrance matting to capture grit before it reaches the floor",
                    "Daily dust mopping or vacuuming",
                    "Damp mopping or auto-scrubbing with a neutral cleaner",
                    "Periodic spray buffing or burnishing where the finish suits it",
                    "Scrub and recoat when wear appears in traffic lanes",
                ],
            },
            {
                heading: "How often should floors be stripped and sealed?",
                paragraphs: [
                    "There's no single answer. Frequency depends on the floor type, the finish used, the amount and type of foot traffic, whether trolleys or equipment roll across it, and how well daily maintenance is carried out. A busy hospital corridor or school entrance will need attention far more often than a low-traffic office.",
                    "The most cost-effective approach is to inspect floors regularly and plan strips, recoats and routine cleaning together, rather than waiting until the floor looks worn out.",
                ],
            },
            {
                heading: "Slip resistance and safety",
                paragraphs: [
                    "A glossy floor isn't automatically a slippery one, but the wrong finish, residue left by incorrect dilution, or water left on the surface can all increase slip risk. Under work health and safety laws, the people who manage or control a workplace must manage risks including slips, trips and falls.",
                    "In Australia, AS 4663 sets out how to measure the slip resistance of existing pedestrian surfaces, and Standards Australia's handbook SA HB 198 provides guidance on selecting surfaces for different areas. If slip resistance is a concern on your site, a test can confirm whether the current floor and finish are suitable.",
                ],
                bullets: [
                    "Use finishes suited to the floor type and area",
                    "Rinse properly so no cleaning residue is left behind",
                    "Use wet floor signage and barricade areas during work",
                    "Schedule wet work outside busy periods where possible",
                ],
            },
            {
                heading: "Planning work around your operations",
                paragraphs: [
                    "Strip and seal involves wet floors, machinery and drying time, so areas need to be closed while the work is done. Most commercial sites schedule this after hours, on weekends or during shutdown periods, and stage large areas so access routes stay open.",
                ],
            },
            {
                heading: "How Primeway can help",
                paragraphs: [
                    "Primeway provides floor scrubbing, strip and seal and ongoing hard floor maintenance using commercial-grade equipment. We assess your floors, recommend a realistic maintenance schedule, and schedule work to minimise disruption to your business. Contact our team to arrange a floor assessment.",
                ],
            },
        ],
    },
    {
        slug: "commercial-window-cleaning-safe-access-whs-compliance",
        title: "Commercial Window Cleaning: Safe Access & WHS Compliance Standards",
        excerpt:
            "What WHS-compliant window cleaning involves for multi-storey commercial buildings — from water-fed poles and EWPs to rope access, anchor points and shared duties.",
        category: "Compliance",
        publishedAt: "2025-09-28",
        photo: "/images/marketing/home/blog-window-cleaning-glass-door.webp",
        relatedServiceSlug: "commercial-window-cleaning",
        keyTakeaways: [
            "Working at height is one of the highest-risk activities in commercial cleaning.",
            "WHS law requires risks to be managed using the hierarchy of control — work from the ground wherever possible.",
            "Boom-type EWPs with a boom length of 11 metres or more require a high risk work licence (WP class).",
            "Building owners and cleaning contractors share duties and must consult, cooperate and coordinate.",
        ],
        body: [
            {
                heading: "Why window cleaning is a high-risk activity",
                paragraphs: [
                    "Clean windows make a strong first impression, but getting to them is often the hardest part of the job. Falls from height are among the leading causes of serious injury and death in Australian workplaces, which is why Safe Work Australia and state regulators treat working at height as a priority area.",
                    "For facility managers, this means window cleaning is not just a presentation task. It's a work health and safety activity that needs proper planning, the right access method and competent people.",
                ],
            },
            {
                heading: "The legal framework",
                paragraphs: [
                    "Under the model Work Health and Safety (WHS) laws adopted in most Australian jurisdictions, a person conducting a business or undertaking (PCBU) must eliminate risks to health and safety so far as is reasonably practicable, or minimise them where they can't be eliminated. Victoria has its own Occupational Health and Safety Act with similar duties.",
                    "Safe Work Australia's model Code of Practice: Managing the risk of falls at workplaces provides practical guidance on how to do this, including how to select the right control measures for work at height.",
                ],
            },
            {
                heading: "The hierarchy of control for work at height",
                paragraphs: [
                    "The hierarchy of control ranks ways of managing a risk from most to least effective. For window cleaning, it guides which access method should be used.",
                ],
                bullets: [
                    "Eliminate the risk — clean from the ground, for example with water-fed pole systems",
                    "Use a solid construction — work from a permanent platform or balcony with guardrails",
                    "Use a passive fall prevention device — such as an elevating work platform (EWP) or scaffold",
                    "Use a work positioning system — such as industrial rope access",
                    "Use a fall arrest system — harnesses and anchors that stop a fall once it happens",
                    "Use ladders and administrative controls only where higher controls aren't reasonably practicable",
                ],
            },
            {
                heading: "Common access methods",
                paragraphs: [
                    "Water-fed pole systems use purified water delivered through telescopic poles, letting cleaners reach upper storeys while standing safely on the ground. Purified water dries without spotting, so there's no need for squeegeeing at height.",
                    "Elevating work platforms (EWPs), such as scissor lifts and boom lifts, provide a stable, guarded platform. Operators must be trained, and anyone operating a boom-type EWP with a boom length of 11 metres or more must hold a high risk work licence (WP class).",
                    "Industrial rope access lets trained technicians reach facades that can't be reached any other way. It should be carried out by appropriately qualified technicians working to AS/NZS 4488 (Industrial rope access systems), with rescue plans in place. Many high-rise buildings also use building maintenance units (BMUs) or permanent davit systems designed for facade access.",
                ],
            },
            {
                heading: "Anchor points and height safety equipment",
                paragraphs: [
                    "Roof anchor points, static lines and davits must be designed, installed, certified and periodically inspected. The AS/NZS 1891 series covers fall-arrest equipment, and AS/NZS 1891.4 provides guidance on selection, use and maintenance, including regular inspection. Before any work starts, the cleaning contractor should confirm that anchors are within their inspection date and suitable for the planned work.",
                    "Harnesses, lanyards and rope access equipment also need to be inspected before each use and on a documented schedule, and removed from service if damaged.",
                ],
            },
            {
                heading: "Planning: risk assessment and SWMS",
                paragraphs: [
                    "Every window cleaning job at height should start with a site-specific risk assessment and a documented Safe Work Method Statement (SWMS) or equivalent procedure. It should cover the access method, exclusion zones below the work area, weather limits such as high winds, emergency and rescue arrangements, and how the public and building occupants will be protected.",
                ],
                bullets: [
                    "Site inspection and identification of hazards",
                    "Selection of the safest reasonably practicable access method",
                    "Exclusion zones and signage at ground level",
                    "Weather monitoring and stop-work criteria",
                    "A rescue plan for any work using harnesses or rope access",
                ],
            },
            {
                heading: "Shared duties: building owners and contractors",
                paragraphs: [
                    "WHS duties often overlap. The building owner or facility manager controls the building and its permanent height safety systems, while the cleaning contractor controls how the work is carried out. Where more than one party has a duty for the same risk, WHS laws require them to consult, cooperate and coordinate with each other.",
                    "In practice, that means sharing anchor certification records and building access information, agreeing on the work method and schedule, and making sure everyone knows what to do if something goes wrong.",
                ],
            },
            {
                heading: "How Primeway approaches window cleaning",
                paragraphs: [
                    "Primeway delivers commercial window cleaning with safety planned in from the start. We assess each site, prefer ground-based methods such as water-fed poles wherever they're suitable, and use appropriately licensed and trained operators when access equipment is required. Our team is police-checked, fully insured and works under documented safe work procedures. Contact us to arrange a site assessment for your building.",
                ],
            },
        ],
    },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
    return BLOG_POSTS.find((post) => post.slug === slug);
}
