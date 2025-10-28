import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { checkAdminAuth, createAuthResponse } from '@/lib/auth-utils'
import { CreateProductData } from '@/types'

const prisma = new PrismaClient()

// Helper function to generate slug from name
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

// GET /api/admin/products - List all products with pagination and filters
export async function GET(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const isActive = searchParams.get('isActive')
    const isFeatured = searchParams.get('isFeatured')
    const hasStock = searchParams.get('hasStock')
    const sortBy = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    const skip = (page - 1) * limit

    // Build where clause
    const where: Record<string, unknown> = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } }
      ]
    }
    
    if (category) {
      where.category = { slug: category }
    }
    
    if (isActive !== null) {
      where.isActive = isActive === 'true'
    }
    
    if (isFeatured !== null) {
      where.isFeatured = isFeatured === 'true'
    }
    
    if (hasStock === 'true') {
      where.stock = { gt: 0 }
    } else if (hasStock === 'false') {
      where.stock = { lte: 0 }
    }

    // Build orderBy clause
    const orderBy: Record<string, string> = {}
    orderBy[sortBy] = sortOrder

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          images: {
            orderBy: { sortOrder: 'asc' }
          },
          variants: {
            orderBy: { sortOrder: 'asc' }
          },
          _count: {
            select: { reviews: true }
          }
        },
        orderBy,
        skip,
        take: limit
      }),
      prisma.product.count({ where })
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      data: products,
      total,
      page,
      limit,
      totalPages
    })

  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

// POST /api/admin/products - Create new product
export async function POST(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const body: CreateProductData = await request.json()

    // Validate required fields
    if (!body.name || !body.description || !body.price || !body.categoryId) {
      return NextResponse.json(
        { error: 'Missing required fields: name, description, price, categoryId' },
        { status: 400 }
      )
    }

    // Generate slug if not provided
    if (!body.slug) {
      body.slug = generateSlug(body.name)
    }

    // Check if slug already exists
    const existingProduct = await prisma.product.findUnique({
      where: { slug: body.slug }
    })

    if (existingProduct) {
      return NextResponse.json(
        { error: 'Product with this slug already exists' },
        { status: 409 }
      )
    }

    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id: body.categoryId }
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Create product with images and variants
    const product = await prisma.product.create({
      data: {
        name: body.name,
        slug: body.slug,
        description: body.description,
        shortDescription: body.shortDescription,
        price: body.price,
        comparePrice: body.comparePrice,
        stock: body.stock || 0,
        sku: body.sku,
        barcode: body.barcode,
        weight: body.weight,
        dimensions: body.dimensions,
        isActive: body.isActive ?? true,
        isFeatured: body.isFeatured ?? false,
        metaTitle: body.metaTitle,
        metaDescription: body.metaDescription,
        categoryId: body.categoryId,
        images: body.images ? {
          create: body.images.map((img, index) => ({
            url: img.url,
            alt: img.alt,
            sortOrder: img.sortOrder ?? index,
            isPrimary: img.isPrimary ?? index === 0
          }))
        } : undefined,
        variants: body.variants ? {
          create: body.variants.map((variant, index) => ({
            name: variant.name,
            value: variant.value,
            price: variant.price,
            stock: variant.stock,
            sku: variant.sku,
            isActive: variant.isActive ?? true,
            sortOrder: variant.sortOrder ?? index
          }))
        } : undefined
      },
      include: {
        category: true,
        images: {
          orderBy: { sortOrder: 'asc' }
        },
        variants: {
          orderBy: { sortOrder: 'asc' }
        }
      }
    })

    return NextResponse.json(product, { status: 201 })

  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
