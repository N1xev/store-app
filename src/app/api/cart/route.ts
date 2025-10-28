import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/auth";

const prisma = new PrismaClient();

// Simplified auth check for cart operations
async function checkSimpleAuth() {
    try {
        const session = await auth();

        if (!session?.user?.email) {
            return {
                success: false,
                error: "Authentication required",
                status: 401,
            };
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: { id: true, email: true, name: true, role: true },
        });

        if (!user) {
            return { success: false, error: "User not found", status: 404 };
        }

        return { success: true, user };
    } catch (error) {
        console.error("Simple auth error:", error);
        return { success: false, error: "Authentication failed", status: 500 };
    }
}

/**
 * Helper function to retrieve a user's cart, creating one if it doesn't exist.
 * Includes necessary product details for cart items.
 */
async function getUserCart(userId: string) {
    let cart = await prisma.cart.findUnique({
        where: { userId },
        include: {
            items: {
                include: {
                    product: {
                        include: {
                            images: {
                                orderBy: { sortOrder: "asc" },
                                take: 1,
                            },
                            category: true,
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            },
        },
    });

    if (!cart) {
        cart = await prisma.cart.create({
            data: { userId },
            include: {
                items: {
                    include: {
                        product: {
                            include: {
                                images: {
                                    orderBy: { sortOrder: "asc" },
                                    take: 1,
                                },
                                category: true,
                            },
                        },
                    },
                },
            },
        });
    }
    return cart;
}

/**
 * Helper function to calculate cart totals.
 */
function calculateCartTotals(cart: any) {
    const subtotal = cart.items.reduce((sum: number, item: any) => {
        return sum + Number(item.product.price) * item.quantity;
    }, 0);

    const itemCount = cart.items.reduce(
        (sum: number, item: any) => sum + item.quantity,
        0
    );
    return { subtotal, itemCount };
}

/**
 * GET /api/cart
 * Get user's cart with items
 */
export async function GET() {
    try {
        const authResult = await checkSimpleAuth();

        if (!authResult.success || !authResult.user) {
            return NextResponse.json(
                { error: authResult.error },
                { status: authResult.status }
            );
        }

        const user = authResult.user;
        const cart = await getUserCart(user.id);
        const { subtotal, itemCount } = calculateCartTotals(cart);

        return NextResponse.json({
            cart: {
                ...cart,
                subtotal,
                itemCount,
            },
        });
    } catch (error) {
        console.error("Cart API error:", error);
        return NextResponse.json(
            { error: "Failed to fetch cart" },
            { status: 500 }
        );
    }
}

/**
 * POST /api/cart
 * Add new item to cart or update quantity of existing item.
 * This handler now unifies both add and update quantity operations.
 */
export async function POST(request: NextRequest) {
    try {
        const authResult = await checkSimpleAuth();

        if (!authResult.success || !authResult.user) {
            return NextResponse.json(
                { error: authResult.error },
                { status: authResult.status }
            );
        }

        const user = authResult.user;
        const body = await request.json();
        const { productId, quantity } = body; // quantity is now mandatory for POST

        if (!productId || quantity === undefined) {
            return NextResponse.json(
                { error: "Product ID and quantity are required" },
                { status: 400 }
            );
        }

        if (quantity < 0) {
            return NextResponse.json(
                { error: "Quantity cannot be negative" },
                { status: 400 }
            );
        }

        const product = await prisma.product.findUnique({
            where: { id: productId },
            select: { id: true, isActive: true, stock: true, name: true },
        });

        if (!product || !product.isActive) {
            return NextResponse.json(
                { error: "Product not found or inactive" },
                { status: 404 }
            );
        }

        if (quantity > product.stock) {
            return NextResponse.json(
                { error: `Insufficient stock for ${product.name}. Available: ${product.stock}` },
                { status: 400 }
            );
        }

        const cart = await getUserCart(user.id);

        if (quantity === 0) {
            // If quantity is 0, remove the item
            await prisma.cartItem.deleteMany({
                where: {
                    cartId: cart.id,
                    productId,
                },
            });
        } else {
            // Add or update item
            await prisma.cartItem.upsert({
                where: {
                    cartId_productId: {
                        cartId: cart.id,
                        productId,
                    },
                },
                update: { quantity },
                create: {
                    cartId: cart.id,
                    productId,
                    quantity,
                },
            });
        }

        const updatedCart = await getUserCart(user.id);
        const { subtotal, itemCount } = calculateCartTotals(updatedCart);

        return NextResponse.json({
            cart: {
                ...updatedCart,
                subtotal,
                itemCount,
            },
            message: "Cart updated successfully",
        });
    } catch (error) {
        console.error("Cart POST API error:", error);
        return NextResponse.json(
            { error: "Failed to update cart" },
            { status: 500 }
        );
    }
}

/**
 * PUT /api/cart - REMOVED
 * Functionality absorbed by POST handler.
 */
export async function PUT() {
    return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}

/**
 * DELETE /api/cart
 * Remove item from cart or clear entire cart
 */
export async function DELETE(request: NextRequest) {
    try {
        const authResult = await checkSimpleAuth();

        if (!authResult.success || !authResult.user) {
            return NextResponse.json(
                { error: authResult.error },
                { status: authResult.status }
            );
        }

        const user = authResult.user;

        const { searchParams } = request.nextUrl;
        const productId = searchParams.get("productId");
        const clearAll = searchParams.get("clearAll") === "true";

        // Get user's cart
        const cart = await prisma.cart.findUnique({
            where: { userId: user.id },
        });

        if (!cart) {
            return NextResponse.json(
                { error: "Cart not found" },
                { status: 404 }
            );
        }

        if (clearAll) {
            // Clear entire cart
            await prisma.cartItem.deleteMany({
                where: { cartId: cart.id },
            });
        } else if (productId) {
            // Remove specific item
            await prisma.cartItem.deleteMany({
                where: {
                    cartId: cart.id,
                    productId,
                },
            });
        } else {
            return NextResponse.json(
                { error: "Product ID or clearAll parameter required" },
                { status: 400 }
            );
        }

        const updatedCart = await getUserCart(user.id);
        const { subtotal, itemCount } = calculateCartTotals(updatedCart);

        return NextResponse.json({
            cart: {
                ...updatedCart,
                subtotal,
                itemCount,
            },
            message: clearAll ? "Cart cleared successfully" : "Item removed from cart successfully",
        });
    } catch (error) {
        console.error("Delete cart API error:", error);
        return NextResponse.json(
            { error: "Failed to remove item from cart" },
            { status: 500 }
        );
    }
}
