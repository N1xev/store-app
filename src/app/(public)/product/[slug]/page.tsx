'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useCart } from '@/contexts/cart-context'
import Image from 'next/image'
import Link from 'next/link'
import { Product } from '@/types'
import { productApi, ApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  ShoppingCart,
  Heart,
  Share2,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Star
} from 'lucide-react'
import { useProduct } from '@/hooks/use-products'
import { useSubmitReview, useProductReviews } from '@/hooks/use-reviews' // Import review hooks
import { toast } from 'sonner'

export default function ProductPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const { addToCart } = useCart()
  const slug = params.slug as string

  const { data: product, isLoading, isError, error, refetch } = useProduct(slug);
  const { data: reviewsData, isLoading: isLoadingReviews, isError: isErrorReviews, error: reviewsError } = useProductReviews(slug);
  const { mutate: submitReview, isPending: isSubmittingReview } = useSubmitReview(slug);


  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [userRating, setUserRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [reviewComment, setReviewComment] = useState(''); // New state for review comment


  const handleRetry = () => {
    refetch();
  }

  const handleAddToCart = async () => {
    if (!product) return

    // Check if user is logged in
    if (!session) {
      router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname))
      return
    }

    await addToCart(product.id, quantity)
  }

  const handleRatingSubmit = async () => {
    if (!product || !session) {
      if (!session) {
        router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname))
        return
      }
      return
    }

    if (userRating === 0) {
      toast.error('Please select a rating before submitting')
      return
    }
    if (reviewComment.length < 10) {
      toast.error('Comment must be at least 10 characters long');
      return;
    }

    submitReview({ rating: userRating, comment: reviewComment });
    setUserRating(0);
    setReviewComment('');
    setHoveredRating(0);
  }

  const handleQuantityChange = (newQuantity: number) => {
    if (product && newQuantity >= 1 && newQuantity <= (product.stock || 0)) {
      setQuantity(newQuantity)
    }
  }

  const nextImage = () => {
    if (product && product.images.length > 1) {
      setSelectedImageIndex((prev) =>
        prev === product.images.length - 1 ? 0 : prev + 1
      )
    }
  }

  const prevImage = () => {
    if (product && product.images.length > 1) {
      setSelectedImageIndex((prev) =>
        prev === 0 ? product.images.length - 1 : prev - 1
      )
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-4 w-4 bg-gray-200 rounded"></div>
            <div className="h-4 w-20 bg-gray-200 rounded"></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="aspect-square bg-gray-200 rounded-lg"></div>
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-6 bg-gray-200 rounded w-1/4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isError || !product) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {error?.message || 'Product Not Found'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {error?.message || 'The product you are looking for does not exist.'}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => router.back()}>
                Go Back
              </Button>
              {isError && (
                <Button onClick={handleRetry} className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(product.price))

  // Check if product is on sale
  const isOnSale = product.comparePrice && Number(product.comparePrice) > Number(product.price)
  const formattedComparePrice = product.comparePrice ? new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(product.comparePrice)) : null

  // Calculate discount percentage
  const discountPercentage = isOnSale
    ? Math.round(((Number(product.comparePrice) - Number(product.price)) / Number(product.comparePrice)) * 100)
    : 0

  const currentImage = product.images[selectedImageIndex]

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-6 text-sm">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <span className="text-muted-foreground">/</span>
        <Link href="/shop" className="text-muted-foreground hover:text-foreground">
          Shop
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link
          href={`/shop?category=${product.category.slug}`}
          className="text-muted-foreground hover:text-foreground"
        >
          {product.category.name}
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">{product.name}</span>
      </nav>

      {/* Product Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image Gallery */}
        <div className="space-y-4">
          {/* Main Image */}
          <div className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
            {currentImage ? (
              <Image
                src={currentImage.url}
                alt={currentImage.alt || product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="text-gray-400">No Image</span>
              </div>
            )}

            {/* Image Navigation */}
            {product.images.length > 1 && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                  onClick={prevImage}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                  onClick={nextImage}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </>
            )}

            {/* Badges */}
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {product.stock === 0 && (
                <div className="bg-red-500 text-white px-3 py-1 text-sm rounded">
                  Out of Stock
                </div>
              )}
              {isOnSale && (
                <div className="bg-green-500 text-white px-3 py-1 text-sm rounded font-medium">
                  -{discountPercentage}% OFF
                </div>
              )}
              {product.isFeatured && (
                <div className="bg-blue-500 text-white px-3 py-1 text-sm rounded">
                  Featured
                </div>
              )}
            </div>
          </div>

          {/* Thumbnail Images */}
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((image, index) => (
                <button
                  key={image.id}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`relative shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-colors ${
                    index === selectedImageIndex
                      ? 'border-primary'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={image.alt || `${product.name} ${index + 1}`}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-6">
          {/* Title and Category */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">
                {product.category.name}
              </Badge>
              {isOnSale && (
                <Badge variant="destructive" className="bg-green-500">
                  -{discountPercentage}% OFF
                </Badge>
              )}
              {product.isFeatured && (
                <Badge variant="outline">
                  Featured
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold mb-4">{product.name}</h1>

            {/* Pricing */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl font-bold text-primary">{formattedPrice}</span>
              {isOnSale && formattedComparePrice && (
                <span className="text-xl text-muted-foreground line-through">
                  {formattedComparePrice}
                </span>
              )}
            </div>
            {isOnSale && (
              <p className="text-green-600 font-medium">
                You save {formattedComparePrice && formattedPrice ?
                  new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: 'USD',
                  }).format(Number(product.comparePrice) - Number(product.price))
                  : `${discountPercentage}%`
                } ({discountPercentage}% off)
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <h3 className="font-semibold mb-2">Description</h3>
            <p className="text-muted-foreground leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Stock Info */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Stock:</span>
            <Badge variant={product.stock > 0 ? "default" : "destructive"}>
              {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
            </Badge>
          </div>

          {/* Quantity Selector */}
          {product.stock > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantity</label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= 1}
                >
                  -
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={quantity >= product.stock}
                >
                  +
                </Button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              className="w-full"
              size="lg"
              onClick={handleAddToCart}
              disabled={product.stock === 0 || isLoading}
            >
              {isLoading ? (
                <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
              ) : (
                <ShoppingCart className="h-5 w-5 mr-2" />
              )}
              {isLoading
                ? 'Adding to Cart...'
                : product.stock === 0
                  ? 'Out of Stock'
                  : 'Add to Cart'
              }
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1">
                <Heart className="h-4 w-4 mr-2" />
                Wishlist
              </Button>
              <Button variant="outline" className="flex-1">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>

          {/* Product Details */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3">Product Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category:</span>
                  <span>{product.category.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stock:</span>
                  <span>{product.stock} units</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Added:</span>
                  <span>{new Date(product.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rating Section */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Rate this Product</h3>

              {/* Current Rating Display */}
              {product.averageRating && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < Math.floor(product.averageRating!)
                              ? 'text-yellow-400 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {product.averageRating} ({product.reviewCount || 0} reviews)
                    </span>
                  </div>
                </div>
              )}

              {/* User Rating Input */}
              {session ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Your Rating</label>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }, (_, i) => {
                        const starValue = i + 1
                        const isFilled = starValue <= (hoveredRating || userRating)

                        return (
                          <button
                            key={i}
                            type="button"
                            className="transition-colors"
                            onMouseEnter={() => setHoveredRating(starValue)}
                            onMouseLeave={() => setHoveredRating(0)}
                            onClick={() => setUserRating(starValue)}
                          >
                            <Star
                              className={`h-6 w-6 ${
                                isFilled
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300 hover:text-yellow-200'
                              }`}
                            />
                          </button>
                        )
                      })}
                    </div>
                    {userRating > 0 && (
                      <p className="text-sm text-muted-foreground mt-1">
                        You rated this product {userRating} star{userRating !== 1 ? 's' : ''}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="reviewComment" className="text-sm font-medium block">
                      Your Comment
                    </label>
                    <textarea
                      id="reviewComment"
                      rows={4}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="Share your thoughts about this product..."
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                    ></textarea>
                  </div>

                  <Button
                    onClick={handleRatingSubmit}
                    disabled={userRating === 0 || isSubmittingReview || reviewComment.length < 10}
                    className="w-full"
                  >
                    {isSubmittingReview ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Rating'
                    )}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    Please log in to rate this product
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => router.push('/login?callbackUrl=' + encodeURIComponent(window.location.pathname))}
                  >
                    Login to Rate
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Existing Reviews Section */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Customer Reviews ({reviewsData?.totalReviews || 0})</h3>
              {isLoadingReviews ? (
                <div className="text-center text-muted-foreground">Loading reviews...</div>
              ) : isErrorReviews ? (
                <div className="text-center text-destructive">Error loading reviews: {reviewsError?.message}</div>
              ) : reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
                <div className="space-y-6">
                  {reviewsData.reviews.map(review => (
                    <div key={review.id} className="border-b pb-4 last:border-b-0 last:pb-0">
                      <div className="flex items-center gap-3 mb-2">
                        <Image
                          src={review.user.avatar || '/placeholder-avatar.png'} // Use avatar from schema
                          alt={review.user.name || 'User'}
                          width={32}
                          height={32}
                          className="rounded-full"
                        />
                        <div>
                          <p className="font-medium">{review.user.name || 'Anonymous'}</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            {Array.from({ length: 5 }, (_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                                }`}
                              />
                            ))}
                            <span>{review.rating}.0</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{review.comment}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Reviewed on {new Date(review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground">No reviews yet. Be the first to review!</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}