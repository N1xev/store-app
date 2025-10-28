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

// GET /api/products/[slug]/reviews
// Get all reviews for a product
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    const { slug } = await context.params;
    if (!slug) {
        return NextResponse.json({ error: "Product slug is missing" }, { status: 400 });
    }

    const { searchParams } = request.nextUrl;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const offset = (page - 1) * limit;

    try {
        const reviews = await prisma.review.findMany({
            where: {
                product: {
                    slug: slug,
                },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            take: limit,
            skip: offset,
        });

        const totalReviews = await prisma.review.count({
            where: {
                product: {
                    slug: slug,
                },
            },
        });

        return NextResponse.json({
            reviews,
            totalReviews,
            page,
            limit,
            totalPages: Math.ceil(totalReviews / limit),
        });
    } catch (error) {
        console.error("Error fetching product reviews:", error);
        return NextResponse.json(
            { error: "Failed to fetch product reviews" },
            { status: 500 }
        );
    }
}

// POST /api/products/[slug]/reviews
// Submit a new review for a product
export async function POST(
    request: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    const { slug } = await context.params;
    if (!slug) {
        return NextResponse.json({ error: "Product slug is missing" }, { status: 400 });
    }

    const authResult = await checkAuthAndProduct(slug);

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
        // Check if user has already reviewed this product
        const existingReview = await prisma.review.findFirst({
            where: {
                productId: productId,
                userId: userId,
            },
        });

        if (existingReview) {
            return NextResponse.json(
                { error: "You have already reviewed this product" },
                { status: 409 }
            );
        }

        const review = await prisma.review.create({
            data: {
                rating,
                comment,
                productId,
                userId,
            },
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

        return NextResponse.json(review, { status: 201 });
    } catch (error) {
        console.error("Error submitting review:", error);
        return NextResponse.json(
            { error: "Failed to submit review" },
            { status: 500 }
        );
    }
}
