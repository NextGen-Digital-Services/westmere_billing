import {
  BusinessCategory,
  WhatsAppTemplate,
} from "../types";
import { generateId } from "../utils/format";

export const UNSPLASH_PRODUCT_IMAGES: Record<string, string[]> = {
  "Apparel & Kurtas": [
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=400&q=80",
  ],
  "Footwear & Leather": [
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?auto=format&fit=crop&w=400&q=80",
  ],
  "Watches & Accessories": [
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80",
  ],
  "Electronics & Audio": [
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=400&q=80",
  ],
  "Home & Living": [
    "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=400&q=80",
  ],
  "Beauty & Fragrances": [
    "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=400&q=80",
  ],
  "Gourmet & Pantry": [
    "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=400&q=80",
  ],
  "Bags & Travel": [
    "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=400&q=80",
  ],
};

export const INDIAN_FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
  "Krishna", "Ishaan", "Rohan", "Siddharth", "Karan", "Vikram", "Nikhil",
  "Pranav", "Kabir", "Devansh", "Harsh", "Yash", "Ananya", "Diya", "Saanvi",
  "Aadhya", "Kiara", "Myra", "Pari", "Riya", "Kavya", "Meera", "Neha",
  "Priya", "Pooja", "Sneha", "Tanvi", "Ishita", "Shruti", "Nandini", "Divya", "Aditi",
];

export const INDIAN_LAST_NAMES = [
  "Sharma", "Verma", "Patel", "Mehta", "Gupta", "Agarwal", "Joshi", "Kulkarni",
  "Deshmukh", "Nair", "Iyer", "Reddy", "Rao", "Malhotra", "Kapoor", "Bhatia",
  "Choudhary", "Singhania", "Bansal", "Khanna", "Menon", "Pillai", "Saxena", "Tiwari",
];

export const INDIAN_CITIES: { city: string; state: string; pincode: string }[] = [
  { city: "Mumbai", state: "Maharashtra", pincode: "400001" },
  { city: "Pune", state: "Maharashtra", pincode: "411001" },
  { city: "Nagpur", state: "Maharashtra", pincode: "440001" },
  { city: "Bengaluru", state: "Karnataka", pincode: "560001" },
  { city: "New Delhi", state: "Delhi", pincode: "110001" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380001" },
  { city: "Surat", state: "Gujarat", pincode: "395003" },
  { city: "Jaipur", state: "Rajasthan", pincode: "302001" },
  { city: "Hyderabad", state: "Telangana", pincode: "500001" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600001" },
];

export const ROYAL_CATEGORIES_SPEC = [
  {
    name: "Apparel & Kurtas",
    gst: 12,
    hsn: "6205",
    brands: ["FabIndia Craft", "Manyavar", "Raymond Ethnix", "W Aurum"],
    items: [
      "Handloom Cotton Kurta", "Linen Nehru Jacket", "Chanderi Silk Dupatta",
      "Indigo Block Print Shirt", "Kalamkari Wrap Dress", "Khadi Mandarin Tunic",
      "Merino Wool Shawl", "Festive Embroidered Sherwani", "Banarasi Brocade Stole",
      "Tailored Chino Trousers", "Pure Linen Palazzo", "Organic Cotton Polo",
      "Zari Border Saree", "Bandhgala Heritage Vest", "Soft Modal Lounge Set",
    ],
  },
  {
    name: "Footwear & Leather",
    gst: 18,
    hsn: "6403",
    brands: ["Da Milano", "Metro Heritage", "Hidesign", "Bata Royal"],
    items: [
      "Kolhapuri Handcrafted Mojari", "Full-Grain Leather Oxford", "Suede Penny Loafer",
      "Nappa Leather Chelsea Boot", "Cushioned Running Sneaker", "Braided Ethnic Sandal",
      "Formal Monk Strap Shoe", "Minimalist White Court Shoe", "Embossed Leather Belt",
      "Driving Moccasin Tan", "Velvet Zardozi Jutti", "Cork-Sole Comfort Slide",
      "Canvas Heritage Espadrille", "Waterproof Trek Sneaker", "Polished Derby Brogue",
    ],
  },
  {
    name: "Watches & Accessories",
    gst: 18,
    hsn: "9102",
    brands: ["Titan Edge", "Fossil Luxe", "Jaipur Watch Co.", "Ray-Ban Classic"],
    items: [
      "Chronograph Steel Watch", "Sapphire Dress Watch", "Polarized Aviator Sunglasses",
      "Tortoiseshell Wayfarer Frame", "Silk Jacquard Necktie", "Brass Heritage Cufflinks",
      "Automatic Skeleton Timepiece", "Rose Gold Mesh Watch", "Cashmere Pocket Square",
      "Sterling Silver Lapel Pin", "Minimalist Leather Strap Watch", "Blue-Light Acetate Glasses",
      "Handcrafted Beaded Bracelet", "Titanium Slim Watch", "Gift Boxed Tie & Cuff Set",
    ],
  },
  {
    name: "Electronics & Audio",
    gst: 18,
    hsn: "8518",
    brands: ["boAt Studio", "Noise Pro", "Marshall", "Sony India"],
    items: [
      "ANC Wireless Over-Ear Headphones", "AMOLED Fitness Smartwatch", "True Wireless Earbuds Pro",
      "Portable Bluetooth Speaker", "GaN 65W Fast Wall Charger", "MagSafe Braided Power Bank",
      "Mechanical Wireless Keyboard", "4K USB-C Multiport Hub", "Smart Ambient Desk Lamp",
      "Noise-Isolating Neckband", "Studio Condenser USB Mic", "Precision Wireless Mouse",
      "Portable SSD 1TB", "Universal Travel Adapter", "Smart Wi-Fi Plug Trio",
    ],
  },
  {
    name: "Home & Living",
    gst: 12,
    hsn: "6304",
    brands: ["Good Earth", "Chumbak", "Home Centre", "Bombay Dyeing"],
    items: [
      "Jaipur Block Print Bedsheet", "Brass Hammered Urli Bowl", "Hand-Tufted Wool Cushion",
      "Ceramic Pour-Over Coffee Set", "Beeswax Sandalwood Candle", "Bamboo Serving Tray",
      "Copper Hammered Water Pitcher", "Terracotta Aroma Diffuser", "Pure Cotton Waffle Throw",
      "Marble Coaster Set of 6", "Handwoven Jute Runner", "Borosilicate Tea Infuser",
      "Brass Table Diya Pair", "Velvet Quilted Cushion Cover", "Artisanal Spice Box",
    ],
  },
  {
    name: "Beauty & Fragrances",
    gst: 18,
    hsn: "3303",
    brands: ["Forest Essentials", "Kama Ayurveda", "Bombay Shaving Co", "Minimalist"],
    items: [
      "Mysore Sandalwood Eau de Parfum", "Kumkumadi Facial Night Elixir", "Saffron & Almond Body Oil",
      "Rosewater Mist Toner", "Vetiver Luxury Bath Soap Trio", "Cedarwood Beard Grooming Kit",
      "Niacinamide 10% Glow Serum", "Kashmiri Kahwa Lip Balm", "Oud Royale Perfume 100ml",
      "Bhringraj Herbal Hair Oil", "Charcoal Detox Face Scrub", "Shea & Kokum Hand Cream",
      "Jasmine Attar Roll-On", "Vitamin C Brightening Cream", "Ayurvedic Travel Mini Set",
    ],
  },
  {
    name: "Gourmet & Pantry",
    gst: 5,
    hsn: "0902",
    brands: ["Vahdam Teas", "Blue Tokai", "Organic India", "Zoya Artisanal"],
    items: [
      "Darjeeling First Flush Tea", "Single-Estate Arabica Roast", "Kashmiri Mongra Saffron 2g",
      "Wild Forest Multiflora Honey", "Single-Origin Dark Chocolate 70%", "Assam Masala Chai Blend",
      "Roasted Peri-Peri Makhana", "Cold-Pressed Kashmiri Walnut Oil", "Cardamom & Almond Granola",
      "Himalayan Pink Salt Grinder", "Spiced Rose Kahwa Tin", "Artisanal Mango Preserve",
      "Saffron Pistachio Gift Box", "Organic Tulsi Green Tea", "Hazelnut Cold Brew Concentrate",
    ],
  },
  {
    name: "Bags & Travel",
    gst: 18,
    hsn: "4202",
    brands: ["Nappa Dori", "Mokobara", "Safari Select", "DailyObjects"],
    items: [
      "Heritage Leather Weekender Duffel", "16-Inch Padded Laptop Backpack", "Structured Canvas Tote Bag",
      "RFID-Protected Slim Wallet", "Hard-Shell Cabin Trolley 55cm", "Crossbody Sling Messenger",
      "Passport & Boarding Organizer", "Waxed Canvas Camera Satchel", "Full-Grain Cardholder",
      "Foldable Travel Garment Bag", "Vegan Leather Work Tote", "Tech Cable Organizer Pouch",
      "Toiletry Hanging Dopp Kit", "Handloom Ikat Clutch", "Executive Briefcase Tan",
    ],
  },
];

export const DEFAULT_WHATSAPP_TEMPLATES: Omit<
  WhatsAppTemplate,
  "id" | "companyId" | "createdAt" | "updatedAt"
>[] = [
  {
    name: "Invoice PDF",
    category: "utility",
    approvalStatus: "Approved",
    body: "Hello {{customer_name}}, thank you for shopping at {{company_name}}. Your invoice {{invoice_number}} for {{invoice_amount}} is attached. Pending balance: {{pending_amount}}.",
  },
  {
    name: "Payment Confirmation",
    category: "utility",
    approvalStatus: "Approved",
    body: "Dear {{customer_name}}, we received your payment towards invoice {{invoice_number}} at {{company_name}}. Remaining balance: {{pending_amount}}. Thank you!",
  },
  {
    name: "Payment Reminder",
    category: "utility",
    approvalStatus: "Approved",
    body: "Gentle reminder from {{company_name}}: Invoice {{invoice_number}} of {{invoice_amount}} has a pending balance of {{pending_amount}}. Kindly settle at your convenience.",
  },
  {
    name: "Thank You",
    category: "utility",
    approvalStatus: "Approved",
    body: "Thank you for visiting {{company_name}}, {{customer_name}}! We value your patronage and look forward to serving you again soon.",
  },
  {
    name: "Points Earned",
    category: "utility",
    approvalStatus: "Approved",
    body: "Great news {{customer_name}}! You earned loyalty points on invoice {{invoice_number}} at {{company_name}}. Your current balance is {{loyalty_points}} points.",
  },
  {
    name: "Points Redeemed",
    category: "utility",
    approvalStatus: "Approved",
    body: "Hi {{customer_name}}, you redeemed loyalty points on {{invoice_number}} at {{company_name}}. Remaining balance: {{loyalty_points}} points.",
  },
  {
    name: "Coupon Delivery",
    category: "marketing",
    approvalStatus: "Approved",
    body: "Exclusive treat from {{company_name}}, {{customer_name}}! Use code {{coupon_code}} on your next visit to unlock special savings.",
  },
  {
    name: "Birthday Wishes",
    category: "marketing",
    approvalStatus: "Approved",
    body: "Happy Birthday {{customer_name}}! Wishing you a wonderful year ahead from {{company_name}}. Enjoy gift code {{coupon_code}} on us!",
  },
  {
    name: "Anniversary Offer",
    category: "marketing",
    approvalStatus: "Approved",
    body: "Happy Anniversary {{customer_name}}! Celebrate with {{company_name}} using special privilege code {{coupon_code}}.",
  },
  {
    name: "Promotional",
    category: "marketing",
    approvalStatus: "Pending",
    body: "New arrivals just landed at {{company_name}}, {{customer_name}}! Visit us this weekend and apply {{coupon_code}} at checkout.",
  },
  {
    name: "Follow-up",
    category: "marketing",
    approvalStatus: "Approved",
    body: "We miss seeing you at {{company_name}}, {{customer_name}}! Come explore our curated collection with code {{coupon_code}}.",
  },
];

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  "Retail & Department Store",
  "Apparel & Fashion Boutique",
  "Electronics & Appliances",
  "Grocery & Supermarket",
  "Pharmacy & Wellness",
  "Jewellery & Accessories",
  "Hardware & Home Decor",
  "Salon & Personal Care",
];

export function createSeededRandom(seed = 4219): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function makeDateISO(daysAgo: number): string {
  const base = new Date("2026-12-14T10:30:00.000Z");
  base.setUTCDate(base.getUTCDate() - daysAgo);
  return base.toISOString();
}

export function makeDateStr(daysOffset: number): string {
  const base = new Date("2026-12-14T00:00:00.000Z");
  base.setUTCDate(base.getUTCDate() + daysOffset);
  return base.toISOString().slice(0, 10);
}

export { generateId };
