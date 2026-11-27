import db from './db.js';

const products = [
  { name: 'Bananas', category: 'fruit', price: 30, unit: 'bunch', image: '🍌', description: 'Sweet ripe bananas' },
  { name: 'Mangoes', category: 'fruit', price: 50, unit: 'kg', image: '🥭', description: 'Juicy Kenyan mangoes' },
  { name: 'Avocado', category: 'fruit', price: 40, unit: 'piece', image: '🥑', description: 'Hass avocado' },
  { name: 'Pineapple', category: 'fruit', price: 80, unit: 'piece', image: '🍍', description: 'Sweet whole pineapple' },
  { name: 'Oranges', category: 'fruit', price: 60, unit: 'kg', image: '🍊', description: 'Fresh oranges' },
  { name: 'Watermelon', category: 'fruit', price: 150, unit: 'piece', image: '🍉', description: 'Large sweet watermelon' },
  { name: 'Tomatoes', category: 'vegetable', price: 80, unit: 'kg', image: '🍅', description: 'Ripe red tomatoes' },
  { name: 'Onions', category: 'vegetable', price: 70, unit: 'kg', image: '🧅', description: 'Red onions' },
  { name: 'Kale (Sukuma)', category: 'vegetable', price: 20, unit: 'bunch', image: '🥬', description: 'Fresh sukuma wiki' },
  { name: 'Carrots', category: 'vegetable', price: 60, unit: 'kg', image: '🥕', description: 'Sweet carrots' },
  { name: 'Spinach', category: 'vegetable', price: 30, unit: 'bunch', image: '🍃', description: 'Tender spinach' },
  { name: 'Potatoes', category: 'vegetable', price: 100, unit: 'kg', image: '🥔', description: 'Fresh potatoes' },
];

const insert = db.prepare(
  'INSERT INTO products (name, category, price, unit, image, description) VALUES (?, ?, ?, ?, ?, ?)'
);

const count = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
if (count === 0) {
  for (const p of products) {
    insert.run(p.name, p.category, p.price, p.unit, p.image, p.description);
  }
  console.log(`✅ Seeded ${products.length} products`);
} else {
  console.log(`ℹ️  ${count} products already exist — skipping seed`);
}
