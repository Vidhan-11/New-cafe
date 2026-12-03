const products = [
  { name: "Espresso Royale", description: "Rich and concentrated with deep chocolate notes and a velvety finish.", price: 180, category: "coffee", image_url: "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=900&q=80", featured: true },
  { name: "Americano", description: "A smooth double espresso opened up with hot water.", price: 190, category: "coffee", image_url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Hazelnut Cappuccino", description: "Espresso, cloud-soft milk foam, and roasted hazelnut.", price: 250, category: "coffee", image_url: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80", featured: false },
  { name: "Caramel Macchiato", description: "Layered espresso and steamed milk finished with caramel.", price: 260, category: "coffee", image_url: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80", featured: true },
  { name: "Mocha Delight", description: "A comforting meeting of premium cocoa and espresso.", price: 270, category: "coffee", image_url: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Vanilla Latte", description: "Silky steamed milk, espresso, and a hint of vanilla.", price: 230, category: "coffee", image_url: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Chocolate Brownie", description: "Fudgy in the middle with a delicate crisp top.", price: 169, category: "dessert", image_url: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Blueberry Cheesecake", description: "Rich, creamy cheesecake with a bright berry finish.", price: 229, category: "dessert", image_url: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Red Velvet Cake", description: "Soft cocoa sponge layered with smooth cream cheese frosting.", price: 189, category: "dessert", image_url: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Butter Croissant", description: "Flaky, golden layers, baked fresh each morning.", price: 149, category: "bakery", image_url: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Mediterranean Panini", description: "Grilled vegetables, herbs, and a little Mediterranean sunshine.", price: 319, category: "meal", image_url: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Smoky Paneer Sandwich", description: "Smoky paneer, crisp vegetables, and our house chutney.", price: 299, category: "meal", image_url: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Avocado Toast", description: "Ripe avocado on toasted bread with a savory finish.", price: 249, category: "meal", image_url: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Garden Veggie Wrap", description: "Crunchy seasonal vegetables wrapped up with a creamy dressing.", price: 229, category: "meal", image_url: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Cold Brew Reserve", description: "Steeped for 18 hours for a bold, smooth, naturally sweet cup.", price: 240, category: "cold", image_url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=85", featured: true },
  { name: "Iced Vanilla Latte", description: "Espresso, cold milk, and vanilla over ice.", price: 250, category: "cold", image_url: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Classic Iced Coffee", description: "Our chilled coffee favorite, blended smooth and served over ice.", price: 220, category: "cold", image_url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=85", featured: false },
  { name: "Seasonal Fruit Smoothie", description: "A bright blend of seasonal fruit, made fresh to order.", price: 230, category: "cold", image_url: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=900&q=85", featured: false }
];

const gallery = [
  { image_url: "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1100&q=85", alt_text: "Warm light falling across the cafe's cozy interior", caption: "A cozy corner to call your own" },
  { image_url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=85", alt_text: "Welcoming tables and seating inside a modern cafe", caption: "Room for one more" },
  { image_url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85", alt_text: "Coffee being prepared by hand", caption: "Every cup, made with care" },
  { image_url: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1100&q=85", alt_text: "Freshly poured coffee ready to be enjoyed", caption: "Your daily pause" },
  { image_url: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=85", alt_text: "Golden, flaky pastries fresh from the bakery", caption: "Fresh from the bakery" },
  { image_url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=900&q=85", alt_text: "A chilled glass of coffee with ice", caption: "Slow-steeped and chilled" },
  { image_url: "https://images.unsplash.com/photo-1442975631115-c4f7b05b8a2c?auto=format&fit=crop&w=900&q=85", alt_text: "Coffee beans ready to be ground and brewed", caption: "Good things start with good beans" },
  { image_url: "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=1100&q=85", alt_text: "Cafe guests enjoying time together over coffee", caption: "Better when shared" }
];

module.exports = { products, gallery };
