/**
 * Mock Products Creation Script
 * Generates sample products for testing UI features
 * Run with: npx tsx scripts/create-mock-products.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Mock product data
const mockCategories = [
  { name: 'Men\'s Clothing', slug: 'mens-clothing' },
  { name: 'Women\'s Clothing', slug: 'womens-clothing' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Home & Garden', slug: 'home-garden' },
  { name: 'Sports & Outdoors', slug: 'sports-outdoors' },
  { name: 'Books', slug: 'books' }
]

const mockProducts = [
  {
    name: 'Classic Cotton T-Shirt',
    description: 'Comfortable and breathable cotton t-shirt perfect for everyday wear. Made from 100% organic cotton.',
    shortDescription: 'Comfortable cotton t-shirt',
    price: 19.99,
    comparePrice: 29.99,
    stock: 100,
    sku: 'TSHIRT-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.5,
    reviewCount: 25,
    categorySlug: 'mens-clothing'
  },
  {
    name: 'Wireless Bluetooth Headphones',
    description: 'High-quality wireless headphones with noise cancellation and 20-hour battery life. Perfect for music lovers.',
    shortDescription: 'Wireless headphones with noise cancellation',
    price: 89.99,
    stock: 50,
    sku: 'HEADPHONES-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.8,
    reviewCount: 120,
    categorySlug: 'electronics'
  },
  {
    name: 'Elegant Summer Dress',
    description: 'Beautiful floral summer dress made from lightweight fabric. Perfect for any occasion.',
    shortDescription: 'Floral summer dress',
    price: 49.99,
    comparePrice: 69.99,
    stock: 30,
    sku: 'DRESS-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.3,
    reviewCount: 45,
    categorySlug: 'womens-clothing'
  },
  {
    name: 'Smart Fitness Watch',
    description: 'Track your fitness goals with this advanced smartwatch. Features heart rate monitoring, GPS, and more.',
    shortDescription: 'Advanced fitness smartwatch',
    price: 199.99,
    stock: 20,
    sku: 'WATCH-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.7,
    reviewCount: 80,
    categorySlug: 'electronics'
  },
  {
    name: 'Cozy Throw Blanket',
    description: 'Ultra-soft throw blanket perfect for snuggling on the couch. Machine washable and durable.',
    shortDescription: 'Soft throw blanket',
    price: 29.99,
    stock: 75,
    sku: 'BLANKET-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.6,
    reviewCount: 60,
    categorySlug: 'home-garden'
  },
  {
    name: 'Running Shoes',
    description: 'Lightweight running shoes with excellent cushioning and support. Ideal for daily runs.',
    shortDescription: 'Lightweight running shoes',
    price: 79.99,
    comparePrice: 99.99,
    stock: 40,
    sku: 'SHOES-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.4,
    reviewCount: 90,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Bestselling Novel',
    description: 'Captivating novel that will keep you on the edge of your seat. A must-read for book lovers.',
    shortDescription: 'Bestselling novel',
    price: 14.99,
    stock: 200,
    sku: 'BOOK-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.9,
    reviewCount: 150,
    categorySlug: 'books'
  },
  {
    name: 'Premium Coffee Maker',
    description: 'Brew the perfect cup of coffee every morning with this premium coffee maker. Programmable and easy to use.',
    shortDescription: 'Premium coffee maker',
    price: 129.99,
    stock: 15,
    sku: 'COFFEE-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.2,
    reviewCount: 35,
    categorySlug: 'home-garden'
  },
  {
    name: 'Denim Jeans',
    description: 'Classic denim jeans with a comfortable fit. Perfect for casual outings.',
    shortDescription: 'Classic denim jeans',
    price: 59.99,
    stock: 80,
    sku: 'JEANS-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.1,
    reviewCount: 70,
    categorySlug: 'mens-clothing'
  },
  {
    name: 'Laptop Stand',
    description: 'Adjustable laptop stand for better ergonomics. Portable and sturdy.',
    shortDescription: 'Adjustable laptop stand',
    price: 39.99,
    stock: 60,
    sku: 'LAPTOP-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.5,
    reviewCount: 50,
    categorySlug: 'electronics'
  },
  {
    name: 'Yoga Mat',
    description: 'Non-slip yoga mat with excellent grip. Perfect for home workouts.',
    shortDescription: 'Non-slip yoga mat',
    price: 24.99,
    stock: 90,
    sku: 'YOGA-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.6,
    reviewCount: 85,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Garden Hose',
    description: 'Durable garden hose with multiple spray settings. Ideal for watering plants.',
    shortDescription: 'Durable garden hose',
    price: 34.99,
    stock: 45,
    sku: 'HOSE-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.3,
    reviewCount: 40,
    categorySlug: 'home-garden'
  },
  {
    name: 'Mystery Thriller Book',
    description: 'Gripping mystery thriller that will keep you guessing until the end.',
    shortDescription: 'Gripping mystery thriller',
    price: 16.99,
    stock: 120,
    sku: 'BOOK-002',
    isActive: true,
    isFeatured: false,
    averageRating: 4.7,
    reviewCount: 95,
    categorySlug: 'books'
  },
  {
    name: 'Bluetooth Speaker',
    description: 'Portable Bluetooth speaker with 360-degree sound. Waterproof and durable.',
    shortDescription: 'Portable Bluetooth speaker',
    price: 69.99,
    stock: 35,
    sku: 'SPEAKER-001',
    isActive: true,
    isFeatured: true,
    averageRating: 4.4,
    reviewCount: 110,
    categorySlug: 'electronics'
  },
  {
    name: 'Winter Coat',
    description: 'Warm winter coat with insulated lining. Stylish and functional.',
    shortDescription: 'Warm winter coat',
    price: 99.99,
    comparePrice: 129.99,
    stock: 25,
    sku: 'COAT-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.2,
    reviewCount: 55,
    categorySlug: 'womens-clothing'
  },
  {
    name: 'Camping Tent',
    description: 'Easy-to-set-up camping tent for 4 people. Weather-resistant and spacious.',
    shortDescription: 'Easy-to-set-up camping tent',
    price: 149.99,
    stock: 20,
    sku: 'TENT-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.5,
    reviewCount: 75,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Kitchen Blender',
    description: 'High-speed blender for smoothies and soups. Multiple speed settings.',
    shortDescription: 'High-speed blender',
    price: 79.99,
    stock: 40,
    sku: 'BLENDER-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.3,
    reviewCount: 65,
    categorySlug: 'home-garden'
  },
  {
    name: 'Science Fiction Novel',
    description: 'Epic science fiction adventure set in a distant galaxy.',
    shortDescription: 'Epic science fiction novel',
    price: 18.99,
    stock: 150,
    sku: 'BOOK-003',
    isActive: true,
    isFeatured: false,
    averageRating: 4.8,
    reviewCount: 130,
    categorySlug: 'books'
  },
  {
    name: 'Smartphone Case',
    description: 'Protective smartphone case with shock absorption. Slim and stylish.',
    shortDescription: 'Protective smartphone case',
    price: 19.99,
    stock: 100,
    sku: 'CASE-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.1,
    reviewCount: 80,
    categorySlug: 'electronics'
  },
  {
    name: 'Hiking Backpack',
    description: 'Durable hiking backpack with multiple compartments. Comfortable for long hikes.',
    shortDescription: 'Durable hiking backpack',
    price: 89.99,
    stock: 30,
    sku: 'BACKPACK-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.6,
    reviewCount: 90,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Desk Lamp',
    description: 'Adjustable desk lamp with LED lighting. Energy-efficient and modern design.',
    shortDescription: 'Adjustable desk lamp',
    price: 49.99,
    stock: 55,
    sku: 'LAMP-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.4,
    reviewCount: 45,
    categorySlug: 'home-garden'
  },
  {
    name: 'Leather Wallet',
    description: 'Genuine leather wallet with multiple card slots. Classic and durable.',
    shortDescription: 'Genuine leather wallet',
    price: 39.99,
    stock: 70,
    sku: 'WALLET-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.5,
    reviewCount: 60,
    categorySlug: 'mens-clothing'
  },
  {
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with long battery life. Precise tracking.',
    shortDescription: 'Ergonomic wireless mouse',
    price: 29.99,
    stock: 80,
    sku: 'MOUSE-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.3,
    reviewCount: 70,
    categorySlug: 'electronics'
  },
  {
    name: 'Sunglasses',
    description: 'Stylish sunglasses with UV protection. Perfect for sunny days.',
    shortDescription: 'Stylish sunglasses',
    price: 59.99,
    stock: 45,
    sku: 'SUNGLASSES-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.2,
    reviewCount: 50,
    categorySlug: 'womens-clothing'
  },
  {
    name: 'Dumbbell Set',
    description: 'Adjustable dumbbell set for home workouts. Compact and versatile.',
    shortDescription: 'Adjustable dumbbell set',
    price: 99.99,
    stock: 25,
    sku: 'DUMBBELL-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.7,
    reviewCount: 85,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Cookbook',
    description: 'Comprehensive cookbook with easy recipes for beginners.',
    shortDescription: 'Comprehensive cookbook',
    price: 24.99,
    stock: 100,
    sku: 'BOOK-004',
    isActive: true,
    isFeatured: false,
    averageRating: 4.6,
    reviewCount: 95,
    categorySlug: 'books'
  },
  {
    name: 'Plant Pot',
    description: 'Ceramic plant pot with drainage hole. Perfect for indoor plants.',
    shortDescription: 'Ceramic plant pot',
    price: 19.99,
    stock: 60,
    sku: 'POT-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.4,
    reviewCount: 40,
    categorySlug: 'home-garden'
  },
  {
    name: 'Polo Shirt',
    description: 'Classic polo shirt made from breathable fabric. Great for casual and semi-formal occasions.',
    shortDescription: 'Classic polo shirt',
    price: 34.99,
    stock: 90,
    sku: 'POLO-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.3,
    reviewCount: 55,
    categorySlug: 'mens-clothing'
  },
  {
    name: 'Tablet Stand',
    description: 'Adjustable tablet stand for hands-free viewing. Compatible with all tablets.',
    shortDescription: 'Adjustable tablet stand',
    price: 24.99,
    stock: 70,
    sku: 'TABLET-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.5,
    reviewCount: 60,
    categorySlug: 'electronics'
  },
  {
    name: 'Skirt',
    description: 'Elegant skirt with a flattering fit. Made from high-quality fabric.',
    shortDescription: 'Elegant skirt',
    price: 44.99,
    stock: 35,
    sku: 'SKIRT-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.2,
    reviewCount: 45,
    categorySlug: 'womens-clothing'
  },
  {
    name: 'Tennis Racket',
    description: 'Professional tennis racket with excellent control and power.',
    shortDescription: 'Professional tennis racket',
    price: 119.99,
    stock: 20,
    sku: 'RACKET-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.8,
    reviewCount: 100,
    categorySlug: 'sports-outdoors'
  },
  {
    name: 'Wall Clock',
    description: 'Modern wall clock with silent movement. Stylish home decor.',
    shortDescription: 'Modern wall clock',
    price: 29.99,
    stock: 50,
    sku: 'CLOCK-001',
    isActive: true,
    isFeatured: false,
    averageRating: 4.1,
    reviewCount: 35,
    categorySlug: 'home-garden'
  },
  {
    name: 'Biography Book',
    description: 'Inspiring biography of a famous historical figure.',
    shortDescription: 'Inspiring biography',
    price: 21.99,
    stock: 80,
    sku: 'BOOK-005',
    isActive: true,
    isFeatured: false,
    averageRating: 4.7,
    reviewCount: 110,
    categorySlug: 'books'
  }
]

async function createMockCategories() {
  console.log('Creating mock categories...')

  for (const category of mockCategories) {
    try {
      await prisma.category.upsert({
        where: { slug: category.slug },
        update: {},
        create: {
          name: category.name,
          slug: category.slug,
          description: `${category.name} - High quality products`,
          isActive: true,
          sortOrder: 0
        }
      })
      console.log(`✅ Created/Updated category: ${category.name}`)
    } catch (error) {
      console.error(`❌ Error creating category ${category.name}:`, error)
    }
  }
}

async function createMockProducts() {
  console.log('Creating mock products...')

  for (const product of mockProducts) {
    try {
      // Find category
      const category = await prisma.category.findUnique({
        where: { slug: product.categorySlug }
      })

      if (!category) {
        console.log(`⚠️  Category not found for ${product.name}, skipping...`)
        continue
      }

      // Create product
      const createdProduct = await prisma.product.upsert({
        where: { sku: product.sku },
        update: {},
        create: {
          name: product.name,
          slug: product.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
          description: product.description,
          shortDescription: product.shortDescription,
          price: product.price,
          comparePrice: product.comparePrice,
          stock: product.stock,
          sku: product.sku,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          averageRating: product.averageRating || 0,
          reviewCount: product.reviewCount || 0,
          categoryId: category.id
        }
      })

      // Create mock images
      const imageCount = Math.floor(Math.random() * 3) + 1 // 1-3 images
      for (let i = 0; i < imageCount; i++) {
        await prisma.productImage.create({
          data: {
            productId: createdProduct.id,
            url: `https://picsum.photos/400/400?random=${createdProduct.id}-${i}`,
            alt: `${product.name} - Image ${i + 1}`,
            sortOrder: i,
            isPrimary: i === 0
          }
        })
      }

      console.log(`✅ Created product: ${product.name} (${product.sku})`)
    } catch (error) {
      console.error(`❌ Error creating product ${product.name}:`, error)
    }
  }
}

async function main() {
  try {
    console.log('🚀 Starting mock data creation...')

    await createMockCategories()
    await createMockProducts()

    console.log('✅ Mock data creation completed successfully!')
    console.log('')
    console.log('📊 Summary:')
    console.log(`   Categories created: ${mockCategories.length}`)
    console.log(`   Products created: ${mockProducts.length}`)
    console.log('')
    console.log('💡 You can now test the UI with realistic product data.')

  } catch (error) {
    console.error('❌ Mock data creation failed:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
main()