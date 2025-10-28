import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { checkAuth, addSecurityHeaders } from '@/lib/auth-utils'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

/**
 * GET /api/user/profile
 * Get current user's profile information
 */
export async function GET() {
  try {
    // Check user authentication
    const authResult = await checkAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    const userId = authResult.user.id

    // Get user profile with related data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            reviews: true
          }
        }
      }
    })

    if (!user) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'User not found' }, { status: 404 })
      )
    }

    return addSecurityHeaders(
      NextResponse.json({ user })
    )

  } catch (error) {
    console.error('Profile API error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to fetch profile' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * PUT /api/user/profile
 * Update user's profile information
 */
export async function PUT(request: NextRequest) {
  try {
    // Check user authentication
    const authResult = await checkAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    const userId = authResult.user.id
    const body = await request.json()
    const { name, avatar, currentPassword, newPassword } = body

    // Validate input
    if (!name || name.trim().length < 2) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Name must be at least 2 characters long' }, { status: 400 })
      )
    }

    // Prepare update data
    const updateData: {
      name: string
      avatar?: string
      password?: string
    } = {
      name: name.trim()
    }

    if (avatar) {
      updateData.avatar = avatar
    }

    // Handle password change
    if (newPassword) {
      if (!currentPassword) {
        return addSecurityHeaders(
          NextResponse.json({ error: 'Current password is required to change password' }, { status: 400 })
        )
      }

      if (newPassword.length < 8) {
        return addSecurityHeaders(
          NextResponse.json({ error: 'New password must be at least 8 characters long' }, { status: 400 })
        )
      }

      // Verify current password
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true }
      })

      if (!user || !user.password) {
        return addSecurityHeaders(
          NextResponse.json({ error: 'User not found or no password set' }, { status: 404 })
        )
      }

      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password)
      if (!isCurrentPasswordValid) {
        return addSecurityHeaders(
          NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
        )
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12)
      updateData.password = hashedNewPassword
    }

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            reviews: true
          }
        }
      }
    })

    return addSecurityHeaders(
      NextResponse.json({
        user: updatedUser,
        message: 'Profile updated successfully'
      })
    )

  } catch (error) {
    console.error('Profile update API error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * DELETE /api/user/profile
 * Delete user account (soft delete)
 */
export async function DELETE(request: NextRequest) {
  try {
    // Check user authentication
    const authResult = await checkAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    const userId = authResult.user.id
    const body = await request.json()
    const { password, confirmDelete } = body

    if (!confirmDelete) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Account deletion must be confirmed' }, { status: 400 })
      )
    }

    if (!password) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Password is required to delete account' }, { status: 400 })
      )
    }

    // Verify password
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true, email: true }
    })

    if (!user || !user.password) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'User not found' }, { status: 404 })
      )
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Password is incorrect' }, { status: 400 })
      )
    }

    // Soft delete: deactivate account instead of hard delete
    // In a real app, you might want to anonymize data or handle this differently
    await prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted_${Date.now()}_${user.email}`,
        name: 'Deleted User',
        password: null,
        avatar: null
      }
    })

    // Clear user sessions
    await prisma.session.deleteMany({
      where: { userId }
    })

    return addSecurityHeaders(
      NextResponse.json({
        message: 'Account deleted successfully'
      })
    )

  } catch (error) {
    console.error('Profile delete API error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to delete account' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}
