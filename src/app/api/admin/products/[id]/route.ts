import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { checkAdminAuth, createAuthResponse } from '@/lib/auth-utils'
import { UpdateProductData } from '@/types'

const prisma = new PrismaClient()

// GET /api/admin/products/[id] - Get single product for editing
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const { id } = await params

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: {
          orderBy: { sortOrder: 'asc' }
        },
        variants: {
          orderBy: { sortOrder: 'asc' }
        },
        _count: {
          select: { reviews: true, orderItems: true }
        }
      }
    })

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    return NextResponse.json(product)

  } catch (error) {
    console.error('Error fetching product:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

// PUT /api/admin/products/[id] - Update product
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const { id } = await params
    const body: UpdateProductData = await request.json()

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: { images: true, variants: true }
    })

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    // Check if slug is being changed and if it conflicts
    if (body.slug && body.slug !== existingProduct.slug) {
      const slugConflict = await prisma.product.findUnique({
        where: { slug: body.slug }
      })

      if (slugConflict) {
        return NextResponse.json(
          { error: 'Product with this slug already exists' },
          { status: 409 }
        )
      }
    }

    // Check if category exists (if being changed)
    if (body.categoryId && body.categoryId !== existingProduct.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: body.categoryId }
      })

      if (!category) {
        return NextResponse.json(
          { error: 'Category not found' },
          { status: 404 }
        )
      }
    }

    // Update product
    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        name: body.name,
        slug: body.slug,
        description: body.description,
        shortDescription: body.shortDescription,
        price: body.price,
        comparePrice: body.comparePrice,
        stock: body.stock,
        sku: body.sku,
        barcode: body.barcode,
        weight: body.weight,
        dimensions: body.dimensions,
        isActive: body.isActive,
        isFeatured: body.isFeatured,
        metaTitle: body.metaTitle,
        metaDescription: body.metaDescription,
        categoryId: body.categoryId,
        // Handle images update
        ...(body.images && {
          images: {
            deleteMany: {},
            create: body.images.map((img, index) => ({
              url: img.url,
              alt: img.alt,
              sortOrder: img.sortOrder ?? index,
              isPrimary: img.isPrimary ?? index === 0
            }))
          }
        }),
        // Handle variants update
        ...(body.variants && {
          variants: {
            deleteMany: {},
            create: body.variants.map((variant, index) => ({
              name: variant.name,
              value: variant.value,
              price: variant.price,
              stock: variant.stock,
              sku: variant.sku,
              isActive: variant.isActive ?? true,
              sortOrder: variant.sortOrder ?? index
            }))
          }
        })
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

    return NextResponse.json(updatedProduct)

  } catch (error) {
    console.error('Error updating product:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

// DELETE /api/admin/products/[id] - Delete product
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const { id } = await params

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        _count: {
          select: { orderItems: true }
        }
      }
    })

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    // Check if product has orders (prevent deletion if it does)
    if (existingProduct._count.orderItems > 0) {
      return NextResponse.json(
        { error: 'Cannot delete product with existing orders. Consider deactivating instead.' },
        { status: 400 }
      )
    }

    // Delete product (cascade will handle images and variants)
    await prisma.product.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Product deleted successfully' })

  } catch (error) {
    console.error('Error deleting product:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
