import type { ArtisanProfile, Product, StoryObject, StructuredSourcingBrief } from "../types.ts";

export const CRAFT_CATEGORIES = [
  "All products",
  "Furniture",
  "Rugs & Carpets",
  "Textiles",
  "Lighting",
  "Ceramics",
  "Wooden Crafts",
  "Home Décor",
] as const;

export const HOME_CRAFT_CARDS = [
  { label: "Furniture", subtitle: "Solid timber consoles, tables & cane seating", tone: "bg-[#DCEFE5]" },
  { label: "Rugs & Carpets", subtitle: "Hand-knotted Bikaner wool & flatweaves", tone: "bg-[#F3D5C0]" },
  { label: "Home Décor", subtitle: "Dhokra metalwork & sculptural wall reliefs", tone: "bg-[#F7F1E8]" },
  { label: "Lighting", subtitle: "Moradabad spun brass & braided rattan", tone: "bg-[#DCEFE5]" },
  { label: "Textiles", subtitle: "Chanderi block prints & natural indigo", tone: "bg-[#F3D5C0]" },
  { label: "Wooden Crafts", subtitle: "Carved rosewood trays & brass inlay", tone: "bg-[#F7F1E8]" },
  { label: "Ceramics", subtitle: "Wood-ash stoneware & mineral glazes", tone: "bg-[#DCEFE5]" },
  { label: "Custom Manufacturing", subtitle: "AI-guided bespoke hospitality briefs", tone: "bg-[#F3D5C0]" },
] as const;

export const SAMPLE_ARTISANS: ArtisanProfile[] = [
  {
    _id: "sample-artisan-jaipur-wood",
    userId: "sample-user-1",
    businessName: "Jaipur Heritage Woodworks & Looms",
    location: "Jaipur, Rajasthan, India",
    craftSpecialties: ["Furniture", "Solid Walnut & Sheesham", "Brass Inlay"],
    description:
      "Sample family-run woodworking workshop producing mortise-and-tenon walnut consoles, rosewood dining tables, and custom hospitality casegoods.",
    shortStory:
      "Three generations of joiners and hand-carvers working with seasoned Indian timber, natural tung oil finishes, and hand-fitted brass hardware for boutique interiors.",
    materialsAndTechniques: [
      "Kiln-seasoned Indian Walnut & Sheesham",
      "Hand-chiseled relief carving",
      "Mortise-and-tenon joinery",
      "Flush brushed brass inlay",
    ],
    productExamples: ["Hand-carved Walnut Console", "Bespoke Sheesham & Brass Dining Table"],
    b2bCapabilities: [
      "Custom CAD & hospitality dimensions",
      "Pre-production wood finish swatches",
      "Moisture-sealed export crating",
    ],
    monthlyCapacity: "45–60 custom furniture pieces / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 35,
    imageUrl: "/assets/artisans/woodwork-workshop.png",
    isSample: true,
  },
  {
    _id: "sample-artisan-noor-textiles",
    userId: "sample-user-2",
    businessName: "Noor Textile Studio",
    location: "Bhopal, Madhya Pradesh, India",
    craftSpecialties: ["Textiles", "Handloom & Block Print", "Cushions"],
    description:
      "Sample handloom and botanical dye studio crafting Chanderi silk-cotton cushions, throws, and drapery panels for hospitality suites.",
    shortStory:
      "Working alongside master block carvers, Noor Textile Studio pairs hand-spun Chanderi weaves with natural indigo, madder root, and pomegranate-rind pigments.",
    materialsAndTechniques: [
      "Handloom Chanderi silk-cotton",
      "Carved teakwood block printing",
      "Natural indigo & madder vat dyeing",
      "Hand-piped tailoring",
    ],
    productExamples: ["Chanderi Floral Cushions", "Botanical Indigo Suite Runners"],
    b2bCapabilities: [
      "Custom Pantone-inspired botanical palettes",
      "Bespoke cushion & drape sizing",
      "Wash-fastness swatch testing",
    ],
    monthlyCapacity: "400–600 textile units / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 24,
    imageUrl: "/assets/artisans/textile-workshop.jpg",
    isSample: true,
  },
  {
    _id: "sample-artisan-mitti-ceramics",
    userId: "sample-user-3",
    businessName: "Mittihouse Collective",
    location: "Jaipur, Rajasthan, India",
    craftSpecialties: ["Ceramics", "Stoneware Vessels", "Architectural Decor"],
    description:
      "Sample small-batch pottery collective creating wheel-thrown stoneware vessels, planters, and sculptural forms fired in reduced-oxygen kilns.",
    shortStory:
      "Inspired by desert earth tones and courtyard architecture, potters blend local clay bodies with raw feldspar and wood-ash mineral glazes.",
    materialsAndTechniques: [
      "High-fired Jaipur stoneware clay",
      "Wheel-throwing & hand-coiling",
      "Matte mineral & ash glazes",
      "1240°C kiln reduction firing",
    ],
    productExamples: ["Sculpted Ceramic Vessels", "Architectural Courtyard Planters"],
    b2bCapabilities: [
      "Custom glaze color matching",
      "Hospitality tabletop & lobby sets",
      "Foam-in-crate drop-tested packing",
    ],
    monthlyCapacity: "250–350 ceramic pieces / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 28,
    imageUrl: "/assets/products/ceramic-vessels.jpg",
    isSample: true,
  },
  {
    _id: "sample-artisan-ishaan-metal",
    userId: "sample-user-4",
    businessName: "Ishaan Metalcraft",
    location: "Moradabad, Uttar Pradesh, India",
    craftSpecialties: ["Lighting", "Brasswork", "Pendants & Table Lamps"],
    description:
      "Sample brass-spinning and lighting atelier in Moradabad producing patinated table lamps, woven rattan-and-brass pendants, and architectural sconces.",
    shortStory:
      "Combining traditional lathe metal spinning with hand-patination and regional UL/CE-ready electrical assembly for international commercial projects.",
    materialsAndTechniques: [
      "Heavy-gauge spun solid brass",
      "Hand-applied antique patina",
      "Natural braided rattan & linen shades",
      "UL / CE / UKCA socket assembly",
    ],
    productExamples: ["Antique Brass Table Lamp", "Braided Rattan & Aged Brass Pendant"],
    b2bCapabilities: [
      "110V (US) and 230V (EU/UK) wiring options",
      "Custom drop-rod & cord lengths",
      "Brushed, antique, or matte black finishes",
    ],
    monthlyCapacity: "180–240 lighting fixtures / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 32,
    imageUrl: "/assets/products/brass-table-lamp.jpg",
    isSample: true,
  },
  {
    _id: "sample-artisan-bikaner-looms",
    userId: "sample-user-5",
    businessName: "Bikaner Loom Collective",
    location: "Bikaner, Rajasthan, India",
    craftSpecialties: ["Rugs & Carpets", "Hand-Knotted Wool", "Flatweave Dhurries"],
    description:
      "Sample carpet weaving cooperative specializing in high-density Bikaner wool lobby rugs and custom runner dimensions on vertical wooden looms.",
    shortStory:
      "Weavers knot resilient local Bikaner wool yarn—prized for its luster and durability—using time-honored Persian and geometric desert motifs.",
    materialsAndTechniques: [
      "100% Bikaner virgin wool pile",
      "Hand-spun organic cotton warp",
      "100–120 KPSI hand-knotting",
      "Natural sun-washed wool finishing",
    ],
    productExamples: ["Hand-Knotted Bikaner Wool Lobby Rug", "Custom Corridor Runner"],
    b2bCapabilities: [
      "Bespoke room dimensions up to 600 × 900 cm",
      "18 × 18 cm strike-off sample looms",
      "Flame-retardant backing treatment on request",
    ],
    monthlyCapacity: "120–160 sq meters / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 42,
    imageUrl: "/assets/artisans/carpet-workshop.jpg",
    isSample: true,
  },
  {
    _id: "sample-artisan-saharanpur-inlay",
    userId: "sample-user-6",
    businessName: "Saharanpur Woodcraft & Metal Atelier",
    location: "Saharanpur, Uttar Pradesh, India",
    craftSpecialties: ["Wooden Crafts", "Home Décor", "Seating & Inlay"],
    description:
      "Sample fine woodcraft and metal-relief workshop producing cane-and-teak lounge seating, rosewood serving trays, and Dhokra-inspired brass wall panels.",
    shortStory:
      "Blending Saharanpur's fine rosewood carving and brass wire inlay with sculptural lost-wax brass reliefs for boutique hospitality rooms and walls.",
    materialsAndTechniques: [
      "Seasoned Indian Rosewood & Burma-grade Teak",
      "Hand-woven natural rattan cane",
      "Fine brass wire & bone-free resin inlay",
      "Sand-cast & hammered bronze-brass relief",
    ],
    productExamples: [
      "Woven Cane & Solid Teak Lounge Chair",
      "Carved Rosewood & Brass Valet Trays",
      "Hammered Brass & Dhokra Wall Relief",
    ],
    b2bCapabilities: [
      "Monogram & hotel crest brass inlay",
      "Custom wall-art modular grids",
      "Contract-grade matte polyurethane sealing",
    ],
    monthlyCapacity: "150–220 accent pieces / month (illustrative)",
    verificationStatus: "VERIFIED",
    leadTimeDays: 30,
    imageUrl: "/assets/artisans/inlay-workshop.jpg",
    isSample: true,
  },
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    _id: "sample-prod-walnut-console",
    artisanProfileId: "sample-artisan-jaipur-wood",
    artisan: {
      _id: "sample-artisan-jaipur-wood",
      businessName: "Jaipur Heritage Woodworks & Looms",
      location: "Jaipur, Rajasthan, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 35,
    },
    category: "Furniture",
    name: "Hand-carved Walnut Console",
    description:
      "Architectural console table crafted from seasoned Indian walnut with hand-carved relief drawers and tapered legs. Ideal for boutique hotel foyers and residential entryways.",
    baseAmountMinor: 42000,
    maxAmountMinor: 54000,
    currency: "USD",
    minOrderQuantity: 5,
    customizable: true,
    materials: ["Indian Walnut", "Natural Tung Oil Finish", "Brushed Brass Pulls"],
    dimensions: "135 × 40 × 80 cm (customizable)",
    customizationOptions: ["Width 110–180 cm", "Matte oil or satin lacquer", "Aged brass or bronze pulls"],
    leadTimeDays: 35,
    origin: "Jaipur, Rajasthan",
    techniques: "Hand-chiseled botanical drawer relief with mortise-and-tenon frame joinery",
    storyExcerpt: "Shaped over three weeks per batch by Jaipur master carvers using traditional gouges and hand planes.",
    active: true,
    images: [
      {
        url: "/assets/products/walnut-console.jpg",
        sortOrder: 0,
        altText: "Hand-carved Indian Walnut Console Table against warm cream backdrop",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-sheesham-dining",
    artisanProfileId: "sample-artisan-jaipur-wood",
    artisan: {
      _id: "sample-artisan-jaipur-wood",
      businessName: "Jaipur Heritage Woodworks & Looms",
      location: "Jaipur, Rajasthan, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 40,
    },
    category: "Furniture",
    name: "Bespoke Sheesham & Brass Dining Table",
    description:
      "Solid hand-planed Indian rosewood dining table accented with flush brushed-brass ferrules and mitered inlay lines for hospitality dining rooms.",
    baseAmountMinor: 165000,
    maxAmountMinor: 215000,
    currency: "USD",
    minOrderQuantity: 2,
    customizable: true,
    materials: ["Sheesham Rosewood", "Brushed Solid Brass", "Water-Resistant Matte Seal"],
    dimensions: "240 × 105 × 76 cm (up to 320 cm)",
    customizationOptions: ["6, 8, or 10-seater lengths", "Natural, honey, or smoked walnut stain", "Flush brass inlay border"],
    leadTimeDays: 40,
    origin: "Jaipur, Rajasthan",
    techniques: "Hand-planed plank top with dovetail battens and flush brass detailing",
    storyExcerpt: "Selected timber planks are air-dried and matched by grain pattern before brass inlay channels are hand-routed.",
    active: true,
    images: [
      {
        url: "/assets/products/sheesham-dining-table.jpg",
        sortOrder: 0,
        altText: "Bespoke Sheesham and Brass Dining Table in sunlit dining interior",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-cane-chair",
    artisanProfileId: "sample-artisan-saharanpur-inlay",
    artisan: {
      _id: "sample-artisan-saharanpur-inlay",
      businessName: "Saharanpur Woodcraft & Metal Atelier",
      location: "Saharanpur, Uttar Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 32,
    },
    category: "Furniture",
    name: "Woven Cane & Solid Teak Lounge Chair",
    description:
      "Low-profile lounge armchair combining sculpted solid teak armrests with double-woven natural rattan cane webbing for breathable comfort in warm-climate suites.",
    baseAmountMinor: 29500,
    maxAmountMinor: 36000,
    currency: "USD",
    minOrderQuantity: 6,
    customizable: true,
    materials: ["Seasoned Teak Wood", "Natural Rattan Cane Webbing", "Hand-Rubbed Wax"],
    dimensions: "68 × 74 × 76 cm (seat height 41 cm)",
    customizationOptions: ["Natural, warm teak, or espresso frame", "Optional linen seat cushion", "Contract-grade finish"],
    leadTimeDays: 32,
    origin: "Saharanpur, Uttar Pradesh",
    techniques: "Steam-bent teak curves paired with hand-tensioned octagonal cane weave",
    storyExcerpt: "Cane strands are soaked for pliability and hand-woven directly into recessed teak rails.",
    active: true,
    images: [
      {
        url: "/assets/products/cane-teak-chair.jpg",
        sortOrder: 0,
        altText: "Woven Cane and Solid Teak Lounge Chair in sunlit minimalist studio",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-bikaner-rug",
    artisanProfileId: "sample-artisan-bikaner-looms",
    artisan: {
      _id: "sample-artisan-bikaner-looms",
      businessName: "Bikaner Loom Collective",
      location: "Bikaner, Rajasthan, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 42,
    },
    category: "Rugs & Carpets",
    name: "Hand-Knotted Bikaner Wool Lobby Rug",
    description:
      "Dense 120-KPSI hand-knotted Bikaner wool rug featuring muted terracotta, indigo, and ivory geometric borders dyed with botanical extracts.",
    baseAmountMinor: 89000,
    maxAmountMinor: 145000,
    currency: "USD",
    minOrderQuantity: 1,
    customizable: true,
    materials: ["100% Bikaner Wool", "Organic Cotton Warp", "Botanical Indigo & Madder Dyes"],
    dimensions: "240 × 300 cm (custom loom sizes available)",
    customizationOptions: ["Custom room dimensions", "100 or 120 KPSI pile density", "Muted pastel or terracotta palette"],
    leadTimeDays: 42,
    origin: "Bikaner, Rajasthan",
    techniques: "Hand-knotted on vertical looms followed by river-water wash and hand shearing",
    storyExcerpt: "Each square foot carries over 17,000 individual wool knots tied by hand over six weeks.",
    active: true,
    images: [
      {
        url: "/assets/products/bikaner-wool-rug.jpg",
        sortOrder: 0,
        altText: "Hand-Knotted Bikaner Wool Rug with terracotta and indigo geometric motif",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-chanderi-cushions",
    artisanProfileId: "sample-artisan-noor-textiles",
    artisan: {
      _id: "sample-artisan-noor-textiles",
      businessName: "Noor Textile Studio",
      location: "Bhopal, Madhya Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 24,
    },
    category: "Textiles",
    name: "Chanderi Floral Cushions",
    description:
      "Set-ready handloom Chanderi silk-cotton cushions printed with carved teakwood blocks using natural indigo, ochre, and sage botanical dyes.",
    baseAmountMinor: 3200,
    maxAmountMinor: 4400,
    currency: "USD",
    minOrderQuantity: 20,
    customizable: true,
    materials: ["Chanderi Silk-Cotton", "Natural Indigo & Turmeric Dyes", "Concealed Brass Zip"],
    dimensions: "50 × 50 cm (lumbar 35 × 55 cm also available)",
    customizationOptions: ["Piped or knife-edge trim", "3 botanical dye colorways", "Custom hotel inner tag"],
    leadTimeDays: 24,
    origin: "Bhopal & Chanderi, Madhya Pradesh",
    techniques: "Handloom weaving followed by multi-block registration printing and solar drying",
    storyExcerpt: "Four separate carved teak blocks are stamped in precise alignment to layer each floral motif.",
    active: true,
    images: [
      {
        url: "/assets/products/chanderi-cushions.jpg",
        sortOrder: 0,
        altText: "Chanderi handloom block-print cushions on cream linen sofa",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-brass-lamp",
    artisanProfileId: "sample-artisan-ishaan-metal",
    artisan: {
      _id: "sample-artisan-ishaan-metal",
      businessName: "Ishaan Metalcraft",
      location: "Moradabad, Uttar Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 32,
    },
    category: "Lighting",
    name: "Antique Brass Table Lamp",
    description:
      "Hand-spun Moradabad solid brass bedside and desk lamp finished with a subtle warm patina and natural woven linen shade. Available with UL or CE electrical fittings.",
    baseAmountMinor: 9600,
    maxAmountMinor: 13200,
    currency: "USD",
    minOrderQuantity: 10,
    customizable: true,
    materials: ["Spun Solid Brass", "Natural Woven Linen Shade", "Braided Fabric Cord"],
    dimensions: "34 cm shade Ø × 52 cm height",
    customizationOptions: ["US 110V (UL) or EU/UK 230V (CE)", "Antique, brushed, or blackened brass", "Shade fabric weight"],
    leadTimeDays: 32,
    origin: "Moradabad, Uttar Pradesh",
    techniques: "Lathe-spun heavy brass body with hand-burnished sulfide patina",
    storyExcerpt: "Spun from solid brass discs over seasoned hardwood mandrels in Moradabad's metalwork quarter.",
    active: true,
    images: [
      {
        url: "/assets/products/brass-table-lamp.jpg",
        sortOrder: 0,
        altText: "Antique hand-spun solid brass table lamp with linen shade",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-rattan-pendant",
    artisanProfileId: "sample-artisan-ishaan-metal",
    artisan: {
      _id: "sample-artisan-ishaan-metal",
      businessName: "Ishaan Metalcraft",
      location: "Moradabad, Uttar Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 30,
    },
    category: "Lighting",
    name: "Braided Rattan & Aged Brass Pendant",
    description:
      "Sculptural dome pendant pairing hand-braided natural cane louvers with aged solid brass canopies for warm, glare-free hospitality dining illumination.",
    baseAmountMinor: 11800,
    maxAmountMinor: 15500,
    currency: "USD",
    minOrderQuantity: 8,
    customizable: true,
    materials: ["Natural Braided Rattan", "Aged Brass Canopy & Collar", "E27 / E26 Brass Socket"],
    dimensions: "46 cm Ø × 38 cm height (150 cm adjustable cord)",
    customizationOptions: ["38 cm, 46 cm, or 60 cm diameter", "Aged brass or matte black hardware", "Custom drop length"],
    leadTimeDays: 30,
    origin: "Moradabad, Uttar Pradesh",
    techniques: "Hand-braided cane lattice framed over spun solid brass rings",
    storyExcerpt: "Designed to cast dappled warm light across timber dining tables and lounge corners.",
    active: true,
    images: [
      {
        url: "/assets/products/rattan-brass-pendant.jpg",
        sortOrder: 0,
        altText: "Hand-braided rattan and aged brass pendant lamps hanging in warm room",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-ceramic-vessels",
    artisanProfileId: "sample-artisan-mitti-ceramics",
    artisan: {
      _id: "sample-artisan-mitti-ceramics",
      businessName: "Mittihouse Collective",
      location: "Jaipur, Rajasthan, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 28,
    },
    category: "Ceramics",
    name: "Sculpted Ceramic Vessels",
    description:
      "Architectural collection of wheel-thrown Jaipur stoneware vessels finished in tactile matte mineral and terracotta slip glazes.",
    baseAmountMinor: 4800,
    maxAmountMinor: 7200,
    currency: "USD",
    minOrderQuantity: 12,
    customizable: true,
    materials: ["High-Fired Jaipur Stoneware", "Matte Mineral Glaze", "Raw Terracotta Clay"],
    dimensions: "Heights 22–38 cm × 16–24 cm Ø",
    customizationOptions: ["Sandstone white, ochre, or ash charcoal glaze", "Waterproof interior seal", "Mixed 4-shape assortment"],
    leadTimeDays: 28,
    origin: "Jaipur, Rajasthan",
    techniques: "Wheel-thrown in two sections, joined leather-hard, and high-fired at 1240°C",
    storyExcerpt: "Subtle throwing rings remain visible beneath the dry mineral slip to celebrate each potter's hand.",
    active: true,
    images: [
      {
        url: "/assets/products/ceramic-vessels.jpg",
        sortOrder: 0,
        altText: "Sculpted Jaipur stoneware ceramic vessels on travertine plinth",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-rosewood-trays",
    artisanProfileId: "sample-artisan-saharanpur-inlay",
    artisan: {
      _id: "sample-artisan-saharanpur-inlay",
      businessName: "Saharanpur Woodcraft & Metal Atelier",
      location: "Saharanpur, Uttar Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 22,
    },
    category: "Wooden Crafts",
    name: "Carved Rosewood & Brass Valet Trays",
    description:
      "Pair of carved Indian rosewood hospitality serving and bedside valet trays inlaid with fine flush brass lines and food-safe natural oil finish.",
    baseAmountMinor: 3800,
    maxAmountMinor: 5200,
    currency: "USD",
    minOrderQuantity: 15,
    customizable: true,
    materials: ["Indian Rosewood", "Fine Brass Wire Inlay", "Food-Safe Beeswax Finish"],
    dimensions: "Rectangular 42 × 28 cm · Oval 26 × 14 cm",
    customizationOptions: ["Custom engraved hotel crest or brass monogram", "Integrated cut-out handles", "Matte or satin finish"],
    leadTimeDays: 22,
    origin: "Saharanpur, Uttar Pradesh",
    techniques: "Hand-routed channels inlaid with flattened solid brass wire and sanded flush",
    storyExcerpt: "Saharanpur inlay artisans embed delicate brass hairlines into dense rosewood without glue gaps.",
    active: true,
    images: [
      {
        url: "/assets/products/rosewood-trays.jpg",
        sortOrder: 0,
        altText: "Carved Indian rosewood serving and valet trays with brass inlay",
      },
    ],
    isSample: true,
  },
  {
    _id: "sample-prod-dhokra-wall-art",
    artisanProfileId: "sample-artisan-saharanpur-inlay",
    artisan: {
      _id: "sample-artisan-saharanpur-inlay",
      businessName: "Saharanpur Woodcraft & Metal Atelier",
      location: "Saharanpur, Uttar Pradesh, India",
      verificationStatus: "VERIFIED",
      leadTimeDays: 34,
    },
    category: "Home Décor",
    name: "Hammered Brass & Dhokra Wall Relief",
    description:
      "Gallery-grade wall relief handcrafted from hammered bronze-toned brass with traditional coiled geometric textures for statement lobby and suite walls.",
    baseAmountMinor: 24000,
    maxAmountMinor: 34000,
    currency: "USD",
    minOrderQuantity: 4,
    customizable: true,
    materials: ["Hammered Solid Brass", "Lost-Wax Cast Accents", "Concealed Steel Cleat Mount"],
    dimensions: "90 × 65 × 5 cm (modular diptych/triptych sizes)",
    customizationOptions: ["Warm bronze, antique brass, or verdigris patina", "Portrait or landscape orientation", "Custom architectural framing"],
    leadTimeDays: 34,
    origin: "Bastar & Jodhpur Tradition / Metal Studio",
    techniques: "Repoussé chasing and lost-wax bronze-brass casting over textured sheet brass",
    storyExcerpt: "Thousands of rhythmic hammer blows catch shifting daylight across the hand-patinated relief surface.",
    active: true,
    images: [
      {
        url: "/assets/products/dhokra-wall-art.jpg",
        sortOrder: 0,
        altText: "Hammered brass and Dhokra wall relief art on warm limewash wall",
      },
    ],
    isSample: true,
  },
];

export const SAMPLE_STORIES: StoryObject[] = [
  {
    id: "story-walnut-console",
    productId: "sample-prod-walnut-console",
    title: "Hand-carved Walnut Console",
    category: "Furniture",
    originRegion: "Jaipur, Rajasthan",
    imageUrl: "/assets/products/walnut-console.jpg",
    materialsAndTechniques: [
      "Air-seasoned Indian Walnut",
      "Hand-chiseled relief drawers",
      "Mortise-and-tenon joinery",
      "Hand-rubbed tung oil",
    ],
    dimensions: "135 × 40 × 80 cm",
    shortStory:
      "Designed for quiet hotel foyers and residential hallways, this console balances clean contemporary proportions with slow, rhythmic drawer relief carved entirely by hand.",
    makingProcess: [
      "Timber planks are kiln-conditioned to 8–10% moisture content to stay stable across export climates.",
      "Master carvers chalk floral and geometric guides onto the drawer fronts before shaping relief lines with curved gouges.",
      "Three coats of raw tung oil and beeswax are hand-buffed into the grain for a warm, tactile luster.",
    ],
    artisanName: "Jaipur Heritage Woodworks & Looms",
    artisanId: "sample-artisan-jaipur-wood",
    indicativePriceRange: "$420 – $540 / piece (estimate)",
    leadTimeDays: 35,
    isSample: true,
  },
  {
    id: "story-bikaner-rug",
    productId: "sample-prod-bikaner-rug",
    title: "Hand-Knotted Bikaner Wool Lobby Rug",
    category: "Rugs & Carpets",
    originRegion: "Bikaner, Rajasthan",
    imageUrl: "/assets/products/bikaner-wool-rug.jpg",
    materialsAndTechniques: [
      "100% Bikaner highland wool",
      "Hand-spun organic cotton warp",
      "Botanical indigo & madder-root dyes",
      "120 knots per square inch",
    ],
    dimensions: "240 × 300 cm",
    shortStory:
      "Desert wool from western Rajasthan carries natural crimp and resilience. Woven row by row on upright wooden looms, its terracotta and indigo geometry softens large architectural spaces.",
    makingProcess: [
      "Raw wool is scoured, carded, and hand-spun so subtle yarn thickness variations give the surface living depth.",
      "Skeins are immersed in heated botanical dye vats using madder root, indigo leaves, and pomegranate skin.",
      "Two weavers work side-by-side tying over 17,000 knots per square foot before final washing and scissor-shearing.",
    ],
    artisanName: "Bikaner Loom Collective",
    artisanId: "sample-artisan-bikaner-looms",
    indicativePriceRange: "$890 – $1,450 / piece (estimate)",
    leadTimeDays: 42,
    isSample: true,
  },
  {
    id: "story-chanderi-cushions",
    productId: "sample-prod-chanderi-cushions",
    title: "Chanderi Floral Cushions",
    category: "Textiles",
    originRegion: "Bhopal & Chanderi, Madhya Pradesh",
    imageUrl: "/assets/products/chanderi-cushions.jpg",
    materialsAndTechniques: [
      "Handloom Chanderi silk-cotton",
      "Carved teakwood printing blocks",
      "Natural indigo & ochre pigments",
      "Hand-piped seam finishing",
    ],
    dimensions: "50 × 50 cm",
    shortStory:
      "Lightweight Chanderi silk-cotton gives these cushions a gentle sheen while hand-carved wooden blocks stamp layered botanical repeats inspired by monsoon courtyard flora.",
    makingProcess: [
      "Unbleached silk-cotton yardage is woven on pit looms and pre-washed with natural soapnut.",
      "Block printers dip teakwood stamps into thickened indigo and ochre mud-resist pastes, aligning each motif by eye.",
      "Printed cloth is sun-cured, washed in flowing water to reveal dye clarity, and tailored with concealed brass zippers.",
    ],
    artisanName: "Noor Textile Studio",
    artisanId: "sample-artisan-noor-textiles",
    indicativePriceRange: "$32 – $44 / piece (estimate)",
    leadTimeDays: 24,
    isSample: true,
  },
  {
    id: "story-brass-lamp",
    productId: "sample-prod-brass-lamp",
    title: "Antique Brass Table Lamp",
    category: "Lighting",
    originRegion: "Moradabad, Uttar Pradesh",
    imageUrl: "/assets/products/brass-table-lamp.jpg",
    materialsAndTechniques: [
      "Heavy-gauge spun solid brass",
      "Hand-applied warm antique patina",
      "Natural woven linen shade",
      "UL / CE regional wiring options",
    ],
    dimensions: "34 cm Ø × 52 cm H",
    shortStory:
      "Known globally for brass craftsmanship, Moradabad artisans spin sheet brass over wooden forms on traditional lathes, leaving subtle burnish marks that glow beside warm linen shades.",
    makingProcess: [
      "Flat solid brass discs are hand-pressed against rotating hardwood mandrels until seamless contours emerge.",
      "Artisans heat and brush the metal with mild natural oxidizing solutions, then hand-buff highlights to soften the patina.",
      "Each base is weighted, wired to destination voltage standards, and fitted with hand-sewn raw linen shades.",
    ],
    artisanName: "Ishaan Metalcraft",
    artisanId: "sample-artisan-ishaan-metal",
    indicativePriceRange: "$96 – $132 / piece (estimate)",
    leadTimeDays: 32,
    isSample: true,
  },
  {
    id: "story-ceramic-vessels",
    productId: "sample-prod-ceramic-vessels",
    title: "Sculpted Ceramic Vessels",
    category: "Ceramics",
    originRegion: "Jaipur, Rajasthan",
    imageUrl: "/assets/products/ceramic-vessels.jpg",
    materialsAndTechniques: [
      "High-fired Jaipur stoneware",
      "Wood-ash & feldspar mineral glazes",
      "Wheel-thrown sectional joining",
      "1240°C kiln firing",
    ],
    dimensions: "22–38 cm height",
    shortStory:
      "Built for quiet architectural corners and hospitality consoles, these vessels celebrate unhurried potter's wheel work and earthy dry mineral finishes.",
    makingProcess: [
      "Local clay is wedged by hand and thrown in balanced lower and upper profiles that are joined when leather-hard.",
      "Raw mineral slips mixed from ground quartz, feldspar, and wood ash are brushed or dipped for matte texture.",
      "A 36-hour kiln cycle vitrifies the stoneware, creating durable, water-tight sculptural forms.",
    ],
    artisanName: "Mittihouse Collective",
    artisanId: "sample-artisan-mitti-ceramics",
    indicativePriceRange: "$48 – $72 / piece (estimate)",
    leadTimeDays: 28,
    isSample: true,
  },
  {
    id: "story-dhokra-wall-art",
    productId: "sample-prod-dhokra-wall-art",
    title: "Hammered Brass & Dhokra Wall Relief",
    category: "Home Décor",
    originRegion: "Bastar & Jodhpur Metal Tradition",
    imageUrl: "/assets/products/dhokra-wall-art.jpg",
    materialsAndTechniques: [
      "Hand-hammered solid brass plate",
      "Lost-wax cast Dhokra accents",
      "Sulfide bronze-gold patination",
      "Concealed French-cleat mount",
    ],
    dimensions: "90 × 65 × 5 cm",
    shortStory:
      "Uniting rhythmic repoussé hammering with fine coiled wax-thread casting, each wall relief transforms bare plaster walls into warm sculptural focal points.",
    makingProcess: [
      "Heated brass plates are annealed and worked from both front and back over pitch beds using rounded chasing punches.",
      "Coiled beeswax threads are sculpted over clay cores and cast in molten brass using the traditional lost-wax method.",
      "Assembled panels are patinated, waxed to prevent tarnish, and mounted on rigid architectural cleat frames.",
    ],
    artisanName: "Saharanpur Woodcraft & Metal Atelier",
    artisanId: "sample-artisan-saharanpur-inlay",
    indicativePriceRange: "$240 – $340 / piece (estimate)",
    leadTimeDays: 34,
    isSample: true,
  },
];

export const SOURCING_GUIDE_STEPS = [
  {
    step: "01",
    title: "Describe your vision with AI Sourcing",
    detail:
      "Start with a plain-language prompt—share room counts, target style, materials, or inspiration. After quick account sign-in, our AI structures your full B2B brief.",
  },
  {
    step: "02",
    title: "Workshop matching & itemized quote",
    detail:
      "GlobalCraft TradeDesk pairs your brief with a suitable craft workshop, confirms custom dimensions & MOQs, and issues a formal commercial quote.",
  },
  {
    step: "03",
    title: "Deposit protection & milestone photos",
    detail:
      "Authorize the manufacturing deposit securely via Stripe Checkout and follow real workshop progress photos from timber/loom prep to quality check.",
  },
  {
    step: "04",
    title: "Final settlement & export delivery",
    detail:
      "Approve final QC, settle the balance via Stripe Hosted Invoice, and track international sea or air freight straight to your project site.",
  },
];

function matchSampleProduct(prod: Product): Product | undefined {
  const lowerName = prod.name.toLowerCase();
  return SAMPLE_PRODUCTS.find(
    (s) =>
      s.name.toLowerCase() === lowerName ||
      lowerName.includes(s.name.toLowerCase().split(" ")[0] ?? ""),
  );
}

function matchSampleArtisan(artisan: ArtisanProfile): ArtisanProfile | undefined {
  const lower = artisan.businessName.toLowerCase();
  return SAMPLE_ARTISANS.find(
    (s) =>
      s.businessName.toLowerCase() === lower ||
      lower.includes(s.businessName.toLowerCase().split(" ")[0] ?? ""),
  );
}

export function mergeCatalogArtisans(apiArtisans: ArtisanProfile[]): ArtisanProfile[] {
  const enriched = apiArtisans.map((a) => {
    const sample = matchSampleArtisan(a);
    if (!sample) return a;
    return {
      ...sample,
      ...a,
      imageUrl: a.imageUrl || sample.imageUrl,
      shortStory: a.shortStory || sample.shortStory,
      materialsAndTechniques: a.materialsAndTechniques ?? sample.materialsAndTechniques,
      productExamples: a.productExamples ?? sample.productExamples,
      b2bCapabilities: a.b2bCapabilities ?? sample.b2bCapabilities,
      monthlyCapacity: a.monthlyCapacity ?? sample.monthlyCapacity,
      isSample: false,
    };
  });

  const existingNames = new Set(enriched.map((a) => a.businessName.toLowerCase()));
  const extras = SAMPLE_ARTISANS.filter((s) => !existingNames.has(s.businessName.toLowerCase()));
  return [...enriched, ...extras];
}

export function mergeCatalogProducts(
  apiProducts: Product[],
  mergedArtisans: ArtisanProfile[],
): Product[] {
  const enriched = apiProducts.map((p) => {
    const sample = matchSampleProduct(p);
    const hasPlaceholderImg =
      !p.images?.length ||
      p.images[0]?.url?.includes("craft-collection.png") ||
      p.images[0]?.url?.includes("unsplash.com");
    const matchedArtisan = mergedArtisans.find((a) => a._id === p.artisanProfileId);

    return {
      ...sample,
      ...p,
      artisan: p.artisan ?? (matchedArtisan ? {
        _id: matchedArtisan._id,
        businessName: matchedArtisan.businessName,
        location: matchedArtisan.location,
        verificationStatus: matchedArtisan.verificationStatus,
        leadTimeDays: matchedArtisan.leadTimeDays,
      } : sample?.artisan),
      images:
        hasPlaceholderImg && sample?.images?.length
          ? sample.images
          : p.images?.length
            ? p.images
            : sample?.images ?? [],
      dimensions: p.dimensions || sample?.dimensions || "Custom dimensions available on request",
      customizationOptions:
        p.customizationOptions ?? sample?.customizationOptions ?? ["Custom dimensions", "Finish selection"],
      leadTimeDays: p.leadTimeDays ?? p.artisan?.leadTimeDays ?? sample?.leadTimeDays ?? 30,
      origin: p.origin || p.artisan?.location || sample?.origin || "India",
      maxAmountMinor: p.maxAmountMinor ?? sample?.maxAmountMinor,
      isSample: false,
    };
  });

  const existingNames = new Set(enriched.map((p) => p.name.toLowerCase()));
  const extras = SAMPLE_PRODUCTS.filter((s) => !existingNames.has(s.name.toLowerCase()));
  return [...enriched, ...extras];
}

export function extractStructuredBriefFromPrompt(
  prompt: string,
  prefill?: {
    title?: string;
    productType?: string;
    description?: string;
    materials?: string;
    dimensions?: string;
    quantity?: number;
    targetUnitBudgetUsd?: number;
  } | null,
): {
  brief: StructuredSourcingBrief;
  missingFields: string[];
  followUpQuestion: string;
} {
  const text = `${prompt} ${prefill?.description ?? ""}`.trim();
  const lower = text.toLowerCase();

  let productType = prefill?.productType || "Furniture";
  if (/(rug|carpet|dhurrie|kilim|runner)/.test(lower)) productType = "Rugs & Carpets";
  else if (/(lamp|pendant|sconce|lighting|chandelier|lantern)/.test(lower)) productType = "Lighting";
  else if (/(cushion|pillow|textile|throw|linen|curtain|chanderi|fabric|block print)/.test(lower))
    productType = "Textiles";
  else if (/(ceramic|pottery|vase|vessel|planter|terracotta|stoneware)/.test(lower))
    productType = "Ceramics";
  else if (/(tray|bowl|woodcraft|carved box|valet|inlay)/.test(lower)) productType = "Wooden Crafts";
  else if (/(wall art|relief|mirror|decor|décor|dhokra|sculpture)/.test(lower))
    productType = "Home Décor";
  else if (/(table|chair|console|bedside|sofa|bench|furniture|seating|cabinet)/.test(lower))
    productType = "Furniture";

  const qtyMatch =
    text.match(/\b(\d{1,4})\s*(?:pcs|pieces|units|tables|chairs|lamps|rugs|cushions|vessels|sets|rooms?)\b/i) ??
    text.match(/\bneed\s+(\d{1,4})\b/i);
  const rawQty = qtyMatch?.[1] ? Number(qtyMatch[1]) : prefill?.quantity ?? 12;
  const quantity = Math.max(1, Number.isFinite(rawQty) ? rawQty : 12);

  const priceMatch = text.match(/(?:\$|usd\s*)(\d{2,5})/i);
  const targetUnitBudgetUsd = priceMatch?.[1]
    ? Number(priceMatch[1])
    : prefill?.targetUnitBudgetUsd ??
      (productType === "Furniture"
        ? 320
        : productType === "Rugs & Carpets"
          ? 750
          : productType === "Lighting"
            ? 110
            : 65);

  const dimMatch = text.match(/(\d+\s*[x×]\s*\d+(?:\s*[x×]\s*\d+)?\s*(?:cm|mm|in|ft|m)?)/i);
  const dimensions = dimMatch?.[1] || prefill?.dimensions || "";

  let destinationCountry = "US";
  if (/(uk|united kingdom|london|britain|manchester)/.test(lower)) destinationCountry = "GB";
  else if (/(lisbon|portugal|porto)/.test(lower)) destinationCountry = "PT";
  else if (/(paris|france|lyon)/.test(lower)) destinationCountry = "FR";
  else if (/(berlin|germany|munich)/.test(lower)) destinationCountry = "DE";
  else if (/(dubai|uae|abu dhabi|emirates)/.test(lower)) destinationCountry = "AE";
  else if (/(sydney|melbourne|australia)/.test(lower)) destinationCountry = "AU";
  else if (/(canada|toronto|vancouver)/.test(lower)) destinationCountry = "CA";

  const materialMatches: string[] = [];
  if (/walnut/.test(lower)) materialMatches.push("Indian Walnut");
  if (/teak/.test(lower)) materialMatches.push("Seasoned Teak");
  if (/sheesham|rosewood/.test(lower)) materialMatches.push("Sheesham Rosewood");
  if (/brass/.test(lower)) materialMatches.push("Solid Brass");
  if (/rattan|cane/.test(lower)) materialMatches.push("Natural Cane / Rattan");
  if (/wool/.test(lower)) materialMatches.push("Bikaner Wool");
  if (/silk|cotton|chanderi|linen/.test(lower)) materialMatches.push("Handloom Chanderi / Cotton");
  if (/ceramic|stoneware|terracotta/.test(lower)) materialMatches.push("High-Fired Stoneware");

  const materialPreferences =
    materialMatches.length > 0
      ? materialMatches.join(", ")
      : prefill?.materials || "Artisan-recommended heritage materials";

  const timelineMatch = text.match(/(\d+\s*(?:weeks?|months?|days?))/i);
  const targetTimeline = timelineMatch?.[1] || "6–8 weeks (indicative)";

  let designStyle = "Warm contemporary Indian craft";
  if (/minimal|modern/.test(lower)) designStyle = "Minimalist warm architectural";
  else if (/hotel|hospitality|boutique|resort/.test(lower))
    designStyle = "Boutique hospitality grade";
  else if (/carved|traditional|heritage|antique/.test(lower))
    designStyle = "Traditional carved heritage";

  const missingFields: string[] = [];
  if (!dimensions) missingFields.push("dimensions");
  if (!qtyMatch) missingFields.push("exact quantity");
  if (!/(uk|london|lisbon|portugal|france|germany|dubai|uae|australia|usa|us|canada|europe)/.test(lower)) {
    missingFields.push("destination country");
  }
  if (!timelineMatch) missingFields.push("target delivery timeline");

  const cleanTitle =
    prefill?.title ||
    (prompt.trim().length > 6 ? prompt.trim().slice(0, 72) : `Custom ${productType} Sourcing Brief`);

  const followUpQuestion =
    missingFields.length > 0
      ? `I've structured your initial brief for ${productType}. To help an artisan prepare an accurate estimate, could you share ${missingFields.join(", ")}? You can reply here or edit the fields directly below.`
      : `I've extracted all key specifications for your ${quantity}-unit ${productType} brief. Please review the structured fields below and adjust any customization notes before submitting.`;

  return {
    brief: {
      title: cleanTitle,
      productType,
      designStyle,
      dimensions: dimensions || "Standard / To be confirmed with sample",
      materialPreferences,
      quantity,
      targetUnitBudgetUsd,
      currency: "USD",
      destinationCountry,
      customizationRequirements:
        "Custom finish & B2B packaging — confirm specifics before formal quote",
      targetTimeline,
      description: prompt.trim() || prefill?.description || "",
    },
    missingFields,
    followUpQuestion,
  };
}
