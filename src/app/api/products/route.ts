import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET ALL PRODUCTS
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const pageSize = parseInt(searchParams.get('pageSize') || '12', 10)

  // Filtering and Sorting
  const category = searchParams.get('category')
  const minPrice = searchParams.get('minPrice')
  const maxPrice = searchParams.get('maxPrice')
  const rating = searchParams.get('rating') // Existing rating parameter
  const featured = searchParams.get('featured')
  const sort = searchParams.get('sort')
  const search = searchParams.get('search')
  const minRating = searchParams.get('minRating')
  const maxRating = searchParams.get('maxRating')

  const where: any = {}
  let orderBy: any = {}

  if (category) {
    where.category = {
      slug: category,
    }
  }

  if (minPrice || maxPrice) {
    where.price = {}
    if (minPrice) {
      where.price.gte = parseFloat(minPrice)
    }
    if (maxPrice) {
      where.price.lte = parseFloat(maxPrice)
    }
  }

  // Handle search filter
  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: 'insensitive',
        },
      },
      {
        description: {
          contains: search,
          mode: 'insensitive',
        },
      },
    ]
  }

  // Handle rating filter (minRating, maxRating, and existing rating)
  if (minRating || maxRating || rating) {
    where.averageRating = {}
    if (minRating) {
      where.averageRating.gte = parseFloat(minRating)
    }
    if (maxRating) {
      where.averageRating.lte = parseFloat(maxRating)
    }
    // If only 'rating' is provided, treat it as minRating
    if (rating && !minRating) {
      where.averageRating.gte = parseFloat(rating)
    }
  }

  // Handle sorting
  switch (sort) {
    case 'price_asc':
      orderBy = { price: 'asc' }
      break
    case 'price_desc':
      orderBy = { price: 'desc' }
      break
    case 'newest':
      orderBy = { createdAt: 'desc' }
      break
    case 'popularity':
      // Assuming a 'popularity' field exists or can be derived,
      // for now, we'll sort by 'averageRating' as a sensible default for popularity
      orderBy = { averageRating: 'desc' }
      break
    default:
      orderBy = { createdAt: 'desc' } // Default sort
      break
  }

  // Handle featured products
  if (featured === 'true') {
    try {
      const featuredProducts = await prisma.product.findMany({
        where: {
          isFeatured: true,
        },
        include: {
          images: true,
          category: true,
        },
      })
      return NextResponse.json({ products: featuredProducts })
    } catch (err) {
      console.error(err)
      return NextResponse.json(
        { error: 'Internal Server Error' },
        { status: 500 },
      )
    } finally {
      await prisma.$disconnect()
    }
  }

  const skip = (page - 1) * pageSize

  try {
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: pageSize,
        orderBy,
        include: {
          images: true,
          category: true,
        },
      }),
      prisma.product.count({ where }),
    ])

    return NextResponse.json({
      products,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
