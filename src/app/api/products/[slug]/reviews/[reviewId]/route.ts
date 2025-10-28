import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/auth";

const prisma = new PrismaClient();

// Helper function to check authentication and authorization
async function checkAuthAndProduct(slug: string, reviewId?: string) {
    const session = await auth();

    if (!session?.user?.id) {
        return { error: "Authentication required", status: 401 };
    }

    const product = await prisma.product.findUnique({
        where: { slug: slug },
        select: { id: true, name: true },
    });

    if (!product) {
        return { error: "Product not found", status: 404 };
    }

    if (reviewId) {
        const review = await prisma.review.findUnique({
            where: { id: reviewId },
            select: { userId: true },
        });

        if (!review) {
            return { error: "Review not found", status: 404 };
        }

        if (review.userId !== session.user.id) {
            return { error: "Unauthorized", status: 403 };
        }
    }

    return { userId: session.user.id, productId: product.id, productSlug: product.name };
}

// PUT /api/products/[slug]/reviews/[reviewId]
// Update an existing review
export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ slug: string; reviewId: string }> }
) {
    const { slug, reviewId } = await context.params;
    if (!slug || !reviewId) {
        return NextResponse.json({ error: "Product slug or review ID is missing" }, { status: 400 });
    }

    const authResult = await checkAuthAndProduct(slug, reviewId);

    if (authResult.error) {
        return NextResponse.json(
            { error: authResult.error },
            { status: authResult.status }
        );
    }

    const { userId, productId } = authResult;
    if (!userId || !productId) {
        return NextResponse.json(
            { error: "Authentication failed or product not found" },
            { status: 400 }
        );
    }

    const { rating, comment } = await request.json();

    if (!rating || rating < 1 || rating > 5) {
        return NextResponse.json(
            { error: "Rating must be between 1 and 5" },
            { status: 400 }
        );
    }

    if (!comment || comment.length < 10) {
        return NextResponse.json(
            { error: "Comment must be at least 10 characters long" },
            { status: 400 }
        );
    }

    try {
        const review = await prisma.review.update({
            where: { id: reviewId, userId: userId, productId: productId },
            data: { rating, comment },
        });

        // Recalculate average rating and review count for the product
        const productWithReviews = await prisma.product.findUnique({
            where: { id: productId },
            include: { reviews: true },
        });

        if (productWithReviews) {
            const totalRating = productWithReviews.reviews.reduce(
                (sum, r) => sum + r.rating,
                0
            );
            const averageRating = totalRating / productWithReviews.reviews.length;

            await prisma.product.update({
                where: { id: productId },
                data: {
                    averageRating: parseFloat(averageRating.toFixed(1)),
                    reviewCount: productWithReviews.reviews.length,
                },
            });
        }

        return NextResponse.json(review);
    } catch (error) {
        console.error("Error updating review:", error);
        return NextResponse.json(
            { error: "Failed to update review" },
            { status: 500 }
        );
    }
}

// DELETE /api/products/[slug]/reviews/[reviewId]
// Delete an existing review
export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ slug: string; reviewId: string }> }
) {
    const { slug, reviewId } = await context.params;
    if (!slug || !reviewId) {
        return NextResponse.json({ error: "Product slug or review ID is missing" }, { status: 400 });
    }

    const authResult = await checkAuthAndProduct(slug, reviewId);

    if (authResult.error) {
        return NextResponse.json(
            { error: authResult.error },
            { status: authResult.status }
        );
    }

    const { userId, productId } = authResult;

    try {
        await prisma.review.delete({
            where: { id: reviewId, userId: userId, productId: productId },
        });

        // Recalculate average rating and review count for the product
        const productWithReviews = await prisma.product.findUnique({
            where: { id: productId },
            include: { reviews: true },
        });

        if (productWithReviews) {
            const totalRating = productWithReviews.reviews.reduce(
                (sum, r) => sum + r.rating,
                0
            );
            const averageRating =
                productWithReviews.reviews.length > 0
                    ? totalRating / productWithReviews.reviews.length
                    : 0;

            await prisma.product.update({
                where: { id: productId },
                data: {
                    averageRating: parseFloat(averageRating.toFixed(1)),
                    reviewCount: productWithReviews.reviews.length,
                },
            });
        }

        return NextResponse.json(
            { message: "Review deleted successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error deleting review:", error);
        return NextResponse.json(
            { error: "Failed to delete review" },
            { status: 500 }
        );
    }
}