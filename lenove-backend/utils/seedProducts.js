require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const config = require('../config/config');

const products = [
  { name: 'VIP 1', price: 600, dailyIncome: 90, totalIncome: 9000, validityDays: 100, order: 1,
    img: 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=240' },
  { name: 'VIP 2', price: 1200, dailyIncome: 210, totalIncome: 21000, validityDays: 100, order: 2,
    img: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=240' },
  { name: 'VIP 3', price: 2000, dailyIncome: 350, totalIncome: 35000, validityDays: 100, order: 3,
    img: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=240' },
  { name: 'VIP 4', price: 6000, dailyIncome: 1000, totalIncome: 100000, validityDays: 100, order: 4,
    img: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=240' },
  { name: 'VIP 5', price: 9000, dailyIncome: 1600, totalIncome: 160000, validityDays: 100, order: 5,
    img: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=240' },
  { name: 'VIP 6', price: 12000, dailyIncome: 2200, totalIncome: 220000, validityDays: 100, order: 6,
    img: 'https://images.unsplash.com/photo-1542751110-97427bbecf20?w=240' },
  { name: 'VIP 7', price: 18000, dailyIncome: 3500, totalIncome: 350000, validityDays: 100, order: 7,
    img: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=240' },
  { name: 'VIP 8', price: 30000, dailyIncome: 6000, totalIncome: 600000, validityDays: 100, order: 8,
    img: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=240' },
  { name: 'VIP 9', price: 50000, dailyIncome: 12000, totalIncome: 1200000, validityDays: 100, order: 9,
    img: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=240' }
];

async function seed() {
  try {
    await mongoose.connect(config.mongoURI);
    console.log('✅ Connected to MongoDB');
    
    await Product.deleteMany({});
    console.log('🗑️ Cleared existing products');
    
    await Product.insertMany(products);
    console.log(`✅ Inserted ${products.length} products`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seed();