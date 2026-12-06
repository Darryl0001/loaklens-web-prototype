import type { Account, Product, Shop } from './models';

export const demoPassword = 'lokalens-demo';
export const demoAccounts: Account[] = [
  { id: 1, email: 'owner@lokalens.example', password: demoPassword, display_name: '' },
  { id: 2, email: 'pending@lokalens.example', password: demoPassword, display_name: '' },
  { id: 3, email: 'declined@lokalens.example', password: demoPassword, display_name: '' },
  { id: 4, email: 'admin@lokalens.example', password: demoPassword, display_name: '', admin: true },
  { id: 5, email: 'shopper@lokalens.example', password: demoPassword, display_name: 'Alex Reyes' },
];

export const categories = [
  { id: 1, name: "Kitchen" },
  { id: 2, name: "Coffee" },
  { id: 3, name: "Accessories" },
  { id: 4, name: "Home" },
  { id: 5, name: "Food & Drinks" },
  { id: 6, name: "Clothing" },
  { id: 7, name: "Beauty & Personal Care" },
  { id: 8, name: "Electronics" },
  { id: 9, name: "Appliances" },
  { id: 10, name: "Furniture" },
  { id: 11, name: "Garden & Outdoors" },
  { id: 12, name: "Health & Wellness" },
  { id: 13, name: "Sports & Fitness" },
  { id: 14, name: "Books & Stationery" },
  { id: 15, name: "Toys & Games" },
  { id: 16, name: "Baby & Kids" },
  { id: 17, name: "Pet Supplies" },
  { id: 18, name: "Tools & Hardware" },
  { id: 19, name: "Crafts & Gifts" },
  { id: 20, name: "Automotive" },
  { id: 21, name: "Other" },
];

export const seedShops: Shop[] = [
  {id: 1, owner_id: 1, name: "Kusina Corner", address: "12 Maginhawa St., Quezon City", description: "Kitchen staples and compact appliances for everyday cooking.", contact_name: "Ana Reyes", phone: "+63 2 8555 0141", review: "approved", review_note: "", hidden: false},
  {id: 2, owner_id: 102, name: "Bahay Supply", address: "54 Lilac St., Marikina", description: "", contact_name: "", phone: "+63 2 8555 0142", review: "approved", review_note: "", hidden: false},
  {id: 3, owner_id: 103, name: "Suki Home", address: "26 P. Guevarra St., San Juan", description: "", contact_name: "", phone: "+63 2 8555 0143", review: "approved", review_note: "", hidden: false},
  {id: 4, owner_id: 104, name: "Daily Grind Goods", address: "15 Esteban St., Makati", description: "", contact_name: "Paolo Cruz", phone: "", review: "approved", review_note: "", hidden: false},
  {id: 5, owner_id: 105, name: "Habi Studio", address: "8 Malingap St., Quezon City", description: "", contact_name: "", phone: "+63 2 8555 0145", review: "approved", review_note: "", hidden: false},
  {id: 6, owner_id: 2, name: "Sampaguita Homeware", address: "104 J. P. Rizal St., Makati", description: "", contact_name: "", phone: "+63 2 8555 0146", review: "pending", review_note: "", hidden: false},
  {id: 7, owner_id: 3, name: "Luntian Goods", address: "17 Aguirre Ave., Parañaque", description: "", contact_name: "", phone: "+63 2 8555 0147", review: "declined", review_note: "Please confirm the shop address before resubmitting.", hidden: false},
  {id: 8, owner_id: 108, name: "Munting Kitchen", address: "9 West Ave., Quezon City", description: "", contact_name: "", phone: "+63 2 8555 0148", review: "approved", review_note: "", hidden: true},
];

export const seedProducts: Product[] = [
  {id: 1, shop_id: 1, category_id: 1, name: "Everyday Rice Cooker", price: 129900, description: "Ivory and sage 1.2 L rice cooker with a removable nonstick pot and keep-warm mode.", photo: "assets/products/rice_cooker.png", availability: "inStock", publication: "published", hidden: false},
  {id: 2, shop_id: 2, category_id: 1, name: "Mini Rice Cooker", price: 89900, description: "A compact 0.8 L cooker for one or two servings. Includes a measuring cup.", photo: "assets/products/mini_rice_cooker.jpg", availability: "inStock", publication: "published", hidden: false},
  {id: 3, shop_id: 1, category_id: 1, name: "Family Rice Cooker", price: 149900, description: "A 1.8 L cooker with a glass lid, steamer tray and automatic keep-warm mode.", photo: "assets/products/family_rice_cooker.jpg", availability: "inStock", publication: "published", hidden: false},
  {id: 4, shop_id: 3, category_id: 1, name: "Simple Rice Cooker", price: 115000, description: "A no-frills 1 L rice cooker with a single-switch cooking control.", photo: null, availability: "outOfStock", publication: "published", hidden: false},
  {id: 5, shop_id: 2, category_id: 1, name: "Ceramic Rice Cooker", price: null, description: "A 1.5 L cream rice cooker with a ceramic-coated bowl.", photo: null, availability: null, publication: "published", hidden: false},
  {id: 6, shop_id: 4, category_id: 2, name: "Pour-over Coffee Starter Kit", price: 85000, description: "A ceramic coffee dripper, paper filters, and a glass server.", photo: "assets/products/pour_over_kit.jpg", availability: "inStock", publication: "published", hidden: false},
  {id: 7, shop_id: 4, category_id: 2, name: "Stainless Coffee Scoop", price: 18000, description: "A 15 ml stainless steel scoop with a long handle.", photo: null, availability: "inStock", publication: "published", hidden: false},
  {id: 8, shop_id: 4, category_id: 2, name: "Reusable Coffee Filter", price: 32000, description: "A fine-mesh coffee filter for a size 02 cone dripper.", photo: null, availability: "inStock", publication: "published", hidden: false},
  {id: 9, shop_id: 5, category_id: 3, name: "Everyday Canvas Tote", price: 42000, description: "Natural canvas bag with a flat base and a small inside pocket. Measures 38 × 40 cm.", photo: "assets/products/everyday_canvas_tote.jpg", availability: "inStock", publication: "published", hidden: false},
  {id: 10, shop_id: 5, category_id: 3, name: "Market Canvas Tote", price: 55000, description: "A wide canvas tote bag with reinforced straps. Measures 42 × 40 cm.", photo: null, availability: "inStock", publication: "published", hidden: false},
  {id: 11, shop_id: 3, category_id: 4, name: "Woven Storage Basket", price: 68000, description: "A round handwoven storage basket with two handles.", photo: "assets/products/woven_storage_basket.jpg", availability: "inStock", publication: "published", hidden: false},
  {id: 12, shop_id: 1, category_id: 1, name: "Travel Rice Cooker", price: 99000, description: "A slim 0.6 L travel cooker in development.", photo: null, availability: "inStock", publication: "draft", hidden: false},
  {id: 13, shop_id: 1, category_id: 1, name: "Steel Rice Cooker", price: 110000, description: "A 1.2 L rice cooker with a brushed steel lid.", photo: null, availability: "inStock", publication: "published", hidden: true},
  {id: 14, shop_id: 8, category_id: 1, name: "Compact Rice Cooker", price: 109900, description: "A 1 L cooker with a steam vent and carry handle.", photo: null, availability: "inStock", publication: "published", hidden: false},
  {id: 15, shop_id: 1, category_id: 1, name: "Classic Rice Cooker", price: 125000, description: "A 1.2 L cooker with a removable lid.", photo: null, availability: "inStock", publication: "unpublished", hidden: false},
  {id: 16, shop_id: 2, category_id: 1, name: "Electric Kettle", price: 76000, description: "A cordless 1.7 L kettle with an automatic shutoff.", photo: null, availability: "inStock", publication: "published", hidden: false},
];
