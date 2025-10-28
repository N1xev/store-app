import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/auth";

const prisma = new PrismaClient();

// Helper function to check authentication
async function checkAuth() {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Authentication required", status: 401 };
    }
    return { userId: session.user.id };
}

// GET /api/user/wishlist
// Get user's wishlist
export async function GET() {
    const authResult = await checkAuth();
    if (authResult.error) {
        return NextResponse.json(
            { error: authResult.error },
            { status: authResult.status }
        );
    }
    const { userId } = authResult;

    try {
        const wishlist = await prisma.wishlist.findUnique({
            where: { userId: userId },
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

        return NextResponse.json(wishlist || { userId, items: [] });
    } catch (error) {
        console.error("Error fetching wishlist:", error);
        return NextResponse.json(
            { error: "Failed to fetch wishlist" },
            { status: 500 }
        );
    }
}

// POST /api/user/wishlist
// Add item to wishlist
export async function POST(request: NextRequest) {
    const authResult = await checkAuth();
    if (authResult.error) {
        return NextResponse.json(
            { error: authResult.error },
            { status: authResult.status }
        );
    }
    const { userId } = authResult;

    if (!userId) { // Ensure userId is defined
        return NextResponse.json(
            { error: "Authentication failed" },
            { status: 401 }
        );
    }

    const { productId } = await request.json();

    if (!productId) {
        return NextResponse.json(
            { error: "Product ID is required" },
            { status: 400 }
        );
    }

    try {
        let wishlist = await prisma.wishlist.findUnique({
            where: { userId: userId },
        });

        if (!wishlist) {
            wishlist = await prisma.wishlist.create({
                data: { userId: userId },
            });
        }

        const existingItem = await prisma.wishlistItem.findUnique({
            where: {
                wishlistId_productId: {
                    wishlistId: wishlist.id,
                    productId: productId,
                },
            },
        });

        if (existingItem) {
            return NextResponse.json(
                { message: "Item already in wishlist" },
                { status: 200 }
            );
        }

        await prisma.wishlistItem.create({
            data: {
                wishlistId: wishlist.id,
                productId: productId,
            },
        });

        return NextResponse.json(
            { message: "Item added to wishlist" },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error adding to wishlist:", error);
        return NextResponse.json(
            { error: "Failed to add item to wishlist" },
            { status: 500 }
        );
    }
}

// DELETE /api/user/wishlist
// Remove item from wishlist
export async function DELETE(request: NextRequest) {
    const authResult = await checkAuth();
    if (authResult.error) {
        return NextResponse.json(
            { error: authResult.error },
            { status: authResult.status }
        );
    }
    const { userId } = authResult;

    const { searchParams } = request.nextUrl;
    const productId = searchParams.get("productId");

    if (!productId) {
        return NextResponse.json(
            { error: "Product ID is required" },
            { status: 400 }
        );
    }

    try {
        const wishlist = await prisma.wishlist.findUnique({
            where: { userId: userId },
        });

        if (!wishlist) {
            return NextResponse.json(
                { error: "Wishlist not found" },
                { status: 404 }
            );
        }

        await prisma.wishlistItem.delete({
            where: {
                wishlistId_productId: {
                    wishlistId: wishlist.id,
                    productId: productId,
                },
            },
        });

        return NextResponse.json(
            { message: "Item removed from wishlist" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error removing from wishlist:", error);
        return NextResponse.json(
            { error: "Failed to remove item from wishlist" },
            { status: 500 }
        );
    }
}