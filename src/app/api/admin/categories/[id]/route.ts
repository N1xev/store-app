import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { checkAdminAuth, createAuthResponse } from '@/lib/auth-utils'
import { UpdateCategoryData } from '@/types'

const prisma = new PrismaClient()

// GET /api/admin/categories/[id] - Get single category for editing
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

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true }
        }
      }
    })

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    return NextResponse.json(category)

  } catch (error) {
    console.error('Error fetching category:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

// PUT /api/admin/categories/[id] - Update category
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
    const body: UpdateCategoryData = await request.json()

    // Check if category exists
    const existingCategory = await prisma.category.findUnique({
      where: { id }
    })

    if (!existingCategory) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    // Check if slug is being changed and if it conflicts
    if (body.slug && body.slug !== existingCategory.slug) {
      const slugConflict = await prisma.category.findUnique({
        where: { slug: body.slug }
      })

      if (slugConflict) {
        return NextResponse.json(
          { error: 'Category with this slug already exists' },
          { status: 409 }
        )
      }
    }

    // Update category
    const updateData = {
      name: body.name,
      slug: body.slug,
      description: body.description,
      image: body.image,
      isActive: body.isActive,
      sortOrder: body.sortOrder,
      metaTitle: body.metaTitle,
      metaDescription: body.metaDescription
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: { products: true }
        }
      }
    })

    return NextResponse.json(updatedCategory)

  } catch (error) {
    console.error('Error updating category:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

// DELETE /api/admin/categories/[id] - Delete category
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

    // Check if category exists
    const existingCategory = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true }
        }
      }
    })

    if (!existingCategory) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    // Check if category has products (prevent deletion if it does)
    if (existingCategory._count.products > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category with existing products. Move products to another category first.' },
        { status: 400 }
      )
    }

    // Delete category
    await prisma.category.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Category deleted successfully' })

  } catch (error) {
    console.error('Error deleting category:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
