// Demo data for the in-browser mock backend. Demo-only credentials: never
// reuse these values in a real environment.

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

export const DEMO_PASSWORD = "password123";

export const seedUsers = [
    { id: "u-admin", name: "Marketplace Admin", email: "admin@marketplace.test", password: DEMO_PASSWORD, role: "ADMIN" },
    { id: "u-alice", name: "Alice Martin", email: "alice@example.com", password: DEMO_PASSWORD, role: "CUSTOMER", customerId: "c-alice" },
    { id: "u-bob", name: "Bob Singh", email: "bob@example.com", password: DEMO_PASSWORD, role: "CUSTOMER", customerId: "c-bob" },
    { id: "u-techhub", name: "Priya Patel", email: "techhub@example.com", password: DEMO_PASSWORD, role: "SELLER", sellerId: "s-techhub" },
    { id: "u-vintage", name: "Marco Rossi", email: "vintage@example.com", password: DEMO_PASSWORD, role: "SELLER", sellerId: "s-vintage" },
    { id: "u-peak", name: "Jordan Lee", email: "peak@example.com", password: DEMO_PASSWORD, role: "SELLER", sellerId: "s-peak" },
    { id: "u-maple", name: "Emma Tremblay", email: "maple@example.com", password: DEMO_PASSWORD, role: "SELLER", sellerId: "s-maple" },
    { id: "u-bargain", name: "Kevin Wu", email: "bargain@example.com", password: DEMO_PASSWORD, role: "SELLER", sellerId: "s-bargain" },
];

export const seedCustomers = [
    {
        id: "c-alice", userId: "u-alice", name: "Alice Martin", email: "alice@example.com", phone: "416-555-0142",
        address: { street: "120 Queen St W", city: "Toronto", province: "ON", postalCode: "M5H 2N2", country: "Canada" },
        createdAt: daysAgo(210),
    },
    {
        id: "c-bob", userId: "u-bob", name: "Bob Singh", email: "bob@example.com", phone: "604-555-0199",
        address: { street: "800 Robson St", city: "Vancouver", province: "BC", postalCode: "V6Z 3B7", country: "Canada" },
        createdAt: daysAgo(95),
    },
];

export const seedSellers = [
    { id: "s-techhub", userId: "u-techhub", storeName: "TechHub Outlet", contactName: "Priya Patel", email: "techhub@example.com", phone: "905-555-0110", description: "Certified refurbished and brand-new electronics with a 90-day warranty on everything we sell.", location: "Mississauga, ON", status: "ACTIVE", createdAt: daysAgo(400) },
    { id: "s-vintage", userId: "u-vintage", storeName: "Vintage Vault", contactName: "Marco Rossi", email: "vintage@example.com", phone: "514-555-0175", description: "Hand-picked collectibles, vinyl and vintage finds. Every item is inspected and photographed in-house.", location: "Montréal, QC", status: "ACTIVE", createdAt: daysAgo(720) },
    { id: "s-peak", userId: "u-peak", storeName: "Peak Sports Co.", contactName: "Jordan Lee", email: "peak@example.com", phone: "403-555-0133", description: "Outdoor, cycling and fitness gear for every season. Fast shipping from Calgary.", location: "Calgary, AB", status: "ACTIVE", createdAt: daysAgo(310) },
    { id: "s-maple", userId: "u-maple", storeName: "Maple Home Goods", contactName: "Emma Tremblay", email: "maple@example.com", phone: "613-555-0160", description: "Kitchen, décor and garden essentials, plus books and games for the whole family.", location: "Ottawa, ON", status: "ACTIVE", createdAt: daysAgo(150) },
    { id: "s-bargain", userId: "u-bargain", storeName: "Budget Bargains", contactName: "Kevin Wu", email: "bargain@example.com", phone: "780-555-0188", description: "Clearance deals and overstock.", location: "Edmonton, AB", status: "SUSPENDED", createdAt: daysAgo(60) },
];

const p = (id, sellerId, name, category, condition, price, quantity, description, age, status = "ACTIVE") => ({
    id, sellerId, name, category, condition, price, quantity, description, status,
    imageUrl: "", createdAt: daysAgo(age), updatedAt: daysAgo(Math.max(0, age - 2)),
});

export const seedProducts = [
    p("p-1001", "s-techhub", "Apple MacBook Air 13\" M2 — 256 GB, Midnight", "ELECTRONICS", "REFURBISHED", 949.99, 6, "Certified refurbished MacBook Air with the M2 chip, 8 GB unified memory and 256 GB SSD. Battery health above 90%. Includes original charger and our 90-day warranty.", 3),
    p("p-1002", "s-techhub", "Sony WH-1000XM5 Wireless Noise-Cancelling Headphones", "ELECTRONICS", "NEW", 429.99, 14, "Industry-leading noise cancellation, 30-hour battery life and multipoint Bluetooth. Factory sealed, black.", 6),
    p("p-1003", "s-techhub", "Samsung Galaxy S24 128 GB Unlocked — Onyx Black", "ELECTRONICS", "OPEN_BOX", 799.0, 3, "Open-box unit, inspected and fully tested. Includes all original accessories. Unlocked for all Canadian carriers.", 1),
    p("p-1004", "s-techhub", "Nintendo Switch OLED Console — White", "ELECTRONICS", "USED", 319.5, 2, "Lightly used Switch OLED. Screen protector applied since day one, no scratches. Dock, Joy-Cons and cables included.", 12),
    p("p-1005", "s-techhub", "Logitech MX Master 3S Wireless Mouse", "ELECTRONICS", "NEW", 129.99, 25, "Quiet clicks, 8K DPI tracking on any surface, USB-C quick charging. Graphite.", 20),
    p("p-1006", "s-techhub", "Kindle Paperwhite 16 GB (11th Gen)", "ELECTRONICS", "REFURBISHED", 139.0, 0, "6.8\" glare-free display, adjustable warm light, waterproof. Refurbished to like-new condition.", 30),
    p("p-1007", "s-techhub", "iPad 9th Gen 64 GB Wi-Fi", "ELECTRONICS", "USED", 279.0, 4, "Good working condition with light scuffs on the back. Battery holds a full day of use.", 45, "DISCONTINUED"),
    p("p-2001", "s-vintage", "1978 Star Wars Kenner Darth Vader Action Figure", "COLLECTIBLES", "USED", 185.0, 1, "Original 1978 Kenner figure with lightsaber. Paint wear consistent with age. A great piece for any collection.", 2),
    p("p-2002", "s-vintage", "Fleetwood Mac — Rumours (1977) Original Vinyl LP", "BOOKS", "USED", 64.99, 2, "Original Warner Bros. pressing. Vinyl graded VG+, sleeve VG with minor ring wear.", 9),
    p("p-2003", "s-vintage", "Mid-Century Teak Table Lamp", "HOME_GARDEN", "USED", 145.0, 1, "Danish-style solid teak lamp from the 1960s, rewired for safety. Shade not included.", 15),
    p("p-2004", "s-vintage", "Hand-Painted Ceramic Vase, Signed", "COLLECTIBLES", "USED", 89.0, 1, "Studio pottery vase signed on the base, approx. 28 cm tall. No chips or cracks.", 21),
    p("p-2005", "s-vintage", "Levi's 501 Vintage Denim Jacket — Size M", "FASHION", "USED", 98.0, 3, "Classic trucker jacket in medium wash. Made in USA, 1990s.", 4),
    p("p-2006", "s-vintage", "1990 Upper Deck Hockey Card Lot (200 cards)", "COLLECTIBLES", "USED", 39.99, 5, "Mixed lot including stars and rookies. Stored in sleeves since purchase.", 33),
    p("p-2007", "s-vintage", "Canon AE-1 Program 35 mm Film Camera", "ELECTRONICS", "USED", 249.0, 1, "Tested with film, meter accurate, shutter fires at all speeds. Comes with a 50 mm f/1.8 lens.", 7),
    p("p-3001", "s-peak", "Trek Marlin 5 Mountain Bike — Medium Frame", "SPORTS", "USED", 650.0, 1, "2022 Marlin 5, tuned up last month. New tires and brake pads. Ready to ride.", 5),
    p("p-3002", "s-peak", "Yeti Rambler 26 oz Insulated Bottle", "SPORTS", "NEW", 49.99, 40, "Stainless steel, dishwasher safe, keeps drinks cold all day.", 18),
    p("p-3003", "s-peak", "Bowflex SelectTech 552 Adjustable Dumbbells (Pair)", "SPORTS", "OPEN_BOX", 499.0, 2, "Adjusts from 5 to 52.5 lb. Open box, never used.", 10),
    p("p-3004", "s-peak", "Arc'teryx Beta AR Rain Jacket — Men's L", "FASHION", "NEW", 749.0, 3, "GORE-TEX Pro shell, helmet-compatible hood. Black, tags attached.", 8),
    p("p-3005", "s-peak", "CCM Tacks AS-V Pro Hockey Skates — Size 9", "SPORTS", "NEW", 899.99, 2, "Senior skates with Step Black runners. Heat-moldable boot.", 25),
    p("p-3006", "s-peak", "Coleman Sundome 4-Person Tent", "SPORTS", "NEW", 119.99, 9, "Easy setup in about 10 minutes. WeatherTec system keeps you dry.", 40),
    p("p-3007", "s-peak", "Nike Air Zoom Pegasus 40 Running Shoes — Size 10", "FASHION", "NEW", 159.99, 6, "Responsive cushioning for daily training. Black/white.", 14),
    p("p-4001", "s-maple", "Le Creuset Enameled Cast Iron Dutch Oven 5.5 qt", "HOME_GARDEN", "NEW", 459.95, 5, "Signature round Dutch oven in Flame. Oven safe to 260 °C.", 11),
    p("p-4002", "s-maple", "KitchenAid Artisan Stand Mixer — Empire Red", "HOME_GARDEN", "REFURBISHED", 379.0, 3, "Factory refurbished 5 qt tilt-head mixer with flat beater, dough hook and whisk.", 16),
    p("p-4003", "s-maple", "LEGO Icons Bonsai Tree (10281)", "TOYS", "NEW", 64.99, 12, "Build a beautiful display piece with interchangeable cherry blossoms. Sealed.", 3),
    p("p-4004", "s-maple", "Catan Board Game — 6th Edition", "TOYS", "NEW", 59.99, 18, "The classic strategy game of trading and building for 3–4 players.", 28),
    p("p-4005", "s-maple", "Harry Potter Hardcover Box Set (Books 1–7)", "BOOKS", "USED", 120.0, 1, "Complete hardcover set in original slipcase. Very good condition.", 19),
    p("p-4006", "s-maple", "Dyson V8 Cordless Vacuum", "HOME_GARDEN", "REFURBISHED", 299.99, 0, "Refurbished by Dyson. Up to 40 minutes of run time. Includes 3 tools.", 50),
    p("p-4007", "s-maple", "Raised Cedar Garden Bed 4 × 2 ft", "HOME_GARDEN", "NEW", 89.0, 7, "Naturally rot-resistant cedar. Tool-free assembly.", 22),
    p("p-5001", "s-peak", "Thule Roof Rack Cargo Box — 16 cu ft", "AUTOMOTIVE", "USED", 420.0, 1, "Dual-side opening, locks with two keys. Minor cosmetic scratches.", 13),
    p("p-5002", "s-techhub", "Garmin DriveSmart 66 GPS Navigator", "AUTOMOTIVE", "NEW", 249.99, 8, "6\" display, Alexa built-in, live traffic via the Garmin Drive app.", 26),
    p("p-5003", "s-maple", "Michelin Wiper Blades 22\" (Pair)", "AUTOMOTIVE", "NEW", 34.99, 30, "Beam-style blades with all-weather performance.", 35),
    p("p-6001", "s-bargain", "Generic USB-C Charger 20 W", "ELECTRONICS", "NEW", 9.99, 100, "Fast-charging wall adapter.", 9),
];

const line = (productId, quantity) => {
    const product = seedProducts.find((x) => x.id === productId);
    return {
        productId,
        productName: product.name,
        sellerId: product.sellerId,
        unitPrice: product.price,
        quantity,
        lineTotal: Math.round(product.price * quantity * 100) / 100,
    };
};

const order = (id, customerId, items, status, age, history) => {
    const subtotal = Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
    const shipping = subtotal >= 100 ? 0 : 9.99;
    const tax = Math.round(subtotal * 0.13 * 100) / 100;
    const customer = seedCustomers.find((c) => c.id === customerId);
    return {
        id, customerId, customerName: customer.name, items, status,
        subtotal, shipping, tax, total: Math.round((subtotal + shipping + tax) * 100) / 100,
        shippingAddress: { name: customer.name, ...customer.address },
        createdAt: daysAgo(age), updatedAt: daysAgo(Math.max(0, age - history.length)),
        statusHistory: history.map((s, i) => ({ status: s, at: daysAgo(age - i) })),
    };
};

export const seedOrders = [
    order("o-50001", "c-alice", [line("p-1002", 1)], "DELIVERED", 20, ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"]),
    order("o-50002", "c-alice", [line("p-4003", 2), line("p-4004", 1)], "SHIPPED", 6, ["PENDING", "CONFIRMED", "SHIPPED"]),
    order("o-50003", "c-alice", [line("p-2002", 1)], "PENDING", 1, ["PENDING"]),
    order("o-50004", "c-bob", [line("p-3002", 2)], "CONFIRMED", 3, ["PENDING", "CONFIRMED"]),
    order("o-50005", "c-bob", [line("p-1005", 1)], "CANCELLED", 12, ["PENDING", "CANCELLED"]),
];
