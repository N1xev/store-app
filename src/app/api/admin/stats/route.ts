import { NextResponse } from 'next/server'
import { PrismaClient, OrderStatus } from '@prisma/client'
import { checkAdminAuth, createAuthResponse } from '@/lib/auth-utils'

const prisma = new PrismaClient()

// GET /api/admin/stats - Get dashboard statistics
export async function GET() {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)
    
    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    // Get all statistics in parallel for better performance
    const [
      totalProducts,
      activeProducts,
      totalCategories,
      activeCategories,
      lowStockProducts,
      featuredProducts,
      totalOrders,
      pendingOrders,
      totalUsers,
      adminUsers,
      recentProducts,
      recentOrders
    ] = await Promise.all([
      // Product stats
      prisma.product.count(),
      prisma.product.count({ where: { isActive: true } }),
      
      // Category stats
      prisma.category.count(),
      prisma.category.count({ where: { isActive: true } }),
      
      // Low stock products (stock <= 5)
      prisma.product.count({ where: { stock: { lte: 5 }, isActive: true } }),
      
      // Featured products
      prisma.product.count({ where: { isFeatured: true, isActive: true } }),
      
      // Order stats
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING' } }),
      
      // User stats
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      
      // Recent data for activity feed
      prisma.product.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true
        }
      }),
      
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          totalPrice: true,
          createdAt: true,
          user: {
            select: {
              name: true,
              email: true
            }
          }
        }
      })
    ])

    // Calculate revenue (sum of completed orders: DELIVERED, SHIPPED)
    const revenueResult = await prisma.order.aggregate({
      where: {
        status: {
          in: [OrderStatus.DELIVERED, OrderStatus.SHIPPED]
        }
      },
      _sum: {
        totalPrice: true
      }
    })

    // Calculate monthly revenue (current month)
    const currentMonth = new Date()
    currentMonth.setDate(1)
    currentMonth.setHours(0, 0, 0, 0)

    const monthlyRevenueResult = await prisma.order.aggregate({
      where: {
        status: {
          in: ['DELIVERED', 'SHIPPED']
        },
        createdAt: { gte: currentMonth }
      },
      _sum: { totalPrice: true }
    })

    // Get top selling products (based on order items)
    const topProducts = await prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5
    })

    // Get product details for top selling products
    const topProductDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: {
            id: true,
            name: true,
            price: true,
            images: {
              where: { isPrimary: true },
              take: 1,
              select: { url: true }
            }
          }
        })
        return {
          ...product,
          totalSold: item._sum.quantity || 0
        }
      })
    )

    const stats = {
      // Product statistics
      totalProducts,
      activeProducts,
      inactiveProducts: totalProducts - activeProducts,
      lowStockProducts,
      featuredProducts,
      
      // Category statistics
      totalCategories,
      activeCategories,
      inactiveCategories: totalCategories - activeCategories,
      
      // Order statistics
      totalOrders,
      pendingOrders,
      completedOrders: totalOrders - pendingOrders,
      
      // User statistics
      totalUsers,
      adminUsers,
      regularUsers: totalUsers - adminUsers,
      
      // Revenue statistics
      totalRevenue: Number(revenueResult._sum?.totalPrice || 0),
      monthlyRevenue: Number(monthlyRevenueResult._sum?.totalPrice || 0),
      
      // Recent activity
      recentProducts: recentProducts.map(product => ({
        id: product.id,
        name: product.name,
        createdAt: product.createdAt.toISOString(),
        type: 'product_created'
      })),
      
      recentOrders: recentOrders.map(order => ({
        id: order.id,
        status: order.status,
        totalPrice: Number(order.totalPrice),
        customerName: order.user.name || order.user.email,
        createdAt: order.createdAt.toISOString(),
        type: 'order_created'
      })),
      
      // Top selling products
      topProducts: topProductDetails.filter(Boolean),
      
      // Performance metrics (only count completed orders for average)
      averageOrderValue: (totalOrders - pendingOrders) > 0 ? Number(revenueResult._sum?.totalPrice || 0) / (totalOrders - pendingOrders) : 0,
      
      // Inventory alerts
      outOfStockProducts: await prisma.product.count({ 
        where: { stock: 0, isActive: true } 
      })
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Error fetching admin stats:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
