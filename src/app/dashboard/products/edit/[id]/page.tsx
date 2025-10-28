'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, 
  X, 
  Save, 
  Loader2,
  AlertCircle,
  Image as ImageIcon
} from 'lucide-react'
import { adminApi, ApiError } from '@/lib/api'
import { Product, Category, UpdateProductData } from '@/types'

interface ProductEditPageProps {
  params: Promise<{
    id: string
  }>
}

interface ProductFormData {
  name: string
  slug: string
  description: string
  shortDescription: string
  price: string
  comparePrice: string
  sku: string
  barcode: string
  weight: string
  dimensions: string
  trackQuantity: boolean
  quantity: string
  categoryId: string
  isActive: boolean
  isFeatured: boolean
  metaTitle: string
  metaDescription: string
  tags: string
  saleEnabled: boolean
}

export default function ProductEditPage({ params }: ProductEditPageProps) {
  const router = useRouter()
  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadingImages, setUploadingImages] = useState(false)
  const [productId, setProductId] = useState<string | null>(null)

  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    slug: '',
    description: '',
    shortDescription: '',
    price: '',
    comparePrice: '',
    sku: '',
    barcode: '',
    weight: '',
    dimensions: '',
    trackQuantity: true,
    quantity: '',
    categoryId: '',
    isActive: true,
    isFeatured: false,
    metaTitle: '',
    metaDescription: '',
    tags: '',
    saleEnabled: false
  })


  const [existingImages, setExistingImages] = useState<Array<{ url: string; id?: string }>>([])

  // Load product ID from params
  useEffect(() => {
    const loadProductId = async () => {
      const resolvedParams = await params
      setProductId(resolvedParams.id)
    }
    loadProductId()
  }, [params])

  const loadData = useCallback(async () => {
    if (!productId) return

    try {
      setLoading(true)
      setError(null)

      const [productData, categoriesData] = await Promise.all([
        adminApi.products.getById(productId),
        adminApi.categories.getAll()
      ])

      setProduct(productData)
      setCategories(categoriesData)
      setExistingImages(productData.images || [])

      // Populate form with existing data
      const hasComparePrice = productData.comparePrice && Number(productData.comparePrice) > Number(productData.price)

      setFormData({
        name: productData.name,
        slug: productData.slug,
        description: productData.description || '',
        shortDescription: productData.shortDescription || '',
        price: productData.price.toString(),
        comparePrice: productData.comparePrice?.toString() || '',
        sku: productData.sku || '',
        barcode: productData.barcode || '',
        weight: productData.weight?.toString() || '',
        dimensions: productData.dimensions || '',
        trackQuantity: true, // Default to true for existing products
        quantity: productData.stock?.toString() || '',
        categoryId: productData.categoryId || '',
        isActive: productData.isActive,
        isFeatured: productData.isFeatured,
        metaTitle: productData.metaTitle || '',
        metaDescription: productData.metaDescription || '',
        tags: '', // Tags not in Product type yet
        saleEnabled: Boolean(hasComparePrice)
      })

    } catch (err) {
      console.error('Error loading product:', err)
      setError(err instanceof ApiError ? err.message : 'Failed to load product')
    } finally {
      setLoading(false)
    }
  }, [productId])

  // Load product data and categories
  useEffect(() => {
    if (productId) {
      loadData()
    }
  }, [productId, loadData])

  const handleInputChange = (field: keyof ProductFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Auto-generate slug from name
    if (field === 'name' && typeof value === 'string') {
      const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      setFormData(prev => ({ ...prev, slug }))
    }
  }

  const handleImageUpload = async (files: FileList) => {
    if (files.length === 0) return

    // Validate files
    const fileArray = Array.from(files)
    const maxSize = 5 * 1024 * 1024 // 5MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

    for (const file of fileArray) {
      if (!allowedTypes.includes(file.type)) {
        setError(`Invalid file type: ${file.name}. Only JPEG, PNG, and WebP images are allowed.`)
        return
      }

      if (file.size > maxSize) {
        setError(`File too large: ${file.name}. Maximum size is 5MB.`)
        return
      }
    }

    try {
      setUploadingImages(true)
      setError(null)

      const uploadResponse = await adminApi.uploadFiles(fileArray)

      if (uploadResponse.files) {
        setExistingImages(prev => [
          ...prev,
          ...uploadResponse.files.map(file => ({ url: file.url }))
        ])
      }
    } catch (err) {
      console.error('Error uploading images:', err)
      setError(err instanceof ApiError ? err.message : 'Failed to upload images')
    } finally {
      setUploadingImages(false)
    }
  }

  const removeImage = async (imageUrl: string) => {
    try {
      await adminApi.deleteFile(imageUrl)
      setExistingImages(prev => prev.filter(img => img.url !== imageUrl))
    } catch (err) {
      console.error('Error removing image:', err)
      setError('Failed to remove image')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Comprehensive form validation
    if (!formData.name.trim()) {
      setError('Product name is required')
      return
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      setError('Valid price is required and must be greater than 0')
      return
    }

    // Validate sale pricing
    if (formData.saleEnabled) {
      if (!formData.comparePrice || parseFloat(formData.comparePrice) <= 0) {
        setError('Regular price is required when sale pricing is enabled')
        return
      }

      if (parseFloat(formData.comparePrice) <= parseFloat(formData.price)) {
        setError('Regular price must be higher than sale price')
        return
      }
    }

    // Validate weight if provided
    if (formData.weight && parseFloat(formData.weight) < 0) {
      setError('Weight cannot be negative')
      return
    }

    // Validate quantity if tracking is enabled
    if (formData.trackQuantity && formData.quantity && parseInt(formData.quantity) < 0) {
      setError('Quantity cannot be negative')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const updateData: UpdateProductData = {
        id: productId!,
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        shortDescription: formData.shortDescription.trim() || undefined,
        price: parseFloat(formData.price),
        comparePrice: formData.saleEnabled && formData.comparePrice ? parseFloat(formData.comparePrice) : undefined,
        sku: formData.sku.trim() || undefined,
        barcode: formData.barcode.trim() || undefined,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        dimensions: formData.dimensions.trim() || undefined,
        stock: formData.trackQuantity ? parseInt(formData.quantity) || 0 : undefined,
        categoryId: formData.categoryId || undefined,
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        metaTitle: formData.metaTitle.trim() || undefined,
        metaDescription: formData.metaDescription.trim() || undefined,
        images: existingImages.map(img => ({ url: img.url }))
      }

      await adminApi.products.update(productId!, updateData)
      router.push('/dashboard/products')
      
    } catch (err) {
      console.error('Error updating product:', err)
      setError(err instanceof ApiError ? err.message : 'Failed to update product')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading product...</span>
        </div>
      </div>
    )
  }

  if (error && !product) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Error Loading Product</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => router.push('/dashboard/products')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/dashboard/products')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit Product</h1>
            <p className="text-gray-600">Update product information and settings</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant={product?.isActive ? "default" : "secondary"}>
            {product?.isActive ? 'Active' : 'Inactive'}
          </Badge>
          {product?.isFeatured && (
            <Badge variant="outline">Featured</Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter product name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="slug">URL Slug</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => handleInputChange('slug', e.target.value)}
                  placeholder="product-url-slug"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Product description"
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="shortDescription">Short Description</Label>
              <Textarea
                id="shortDescription"
                value={formData.shortDescription}
                onChange={(e) => handleInputChange('shortDescription', e.target.value)}
                placeholder="Brief description for product cards"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={formData.categoryId}
                onChange={(e) => handleInputChange('categoryId', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a category</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader>
            <CardTitle>Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Sale Toggle */}
            <div className="flex items-center space-x-2 p-4 bg-blue-50 rounded-lg">
              <Switch
                id="saleEnabled"
                checked={formData.saleEnabled}
                onCheckedChange={(checked) => {
                  handleInputChange('saleEnabled', checked)
                  if (!checked) {
                    handleInputChange('comparePrice', '')
                  }
                }}
              />
              <Label htmlFor="saleEnabled" className="font-medium">
                Enable Sale Pricing
              </Label>
              <span className="text-sm text-gray-600">
                Show this product as on sale with discounted pricing
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="price">Sale Price / Current Price *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => handleInputChange('price', e.target.value)}
                  placeholder="0.00"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  The price customers will pay
                </p>
              </div>

              <div>
                <Label htmlFor="comparePrice">
                  Regular Price (before discount)
                  {formData.saleEnabled && <span className="text-red-500"> *</span>}
                </Label>
                <Input
                  id="comparePrice"
                  type="number"
                  step="0.01"
                  value={formData.comparePrice}
                  onChange={(e) => handleInputChange('comparePrice', e.target.value)}
                  placeholder="0.00"
                  disabled={!formData.saleEnabled}
                  required={formData.saleEnabled}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.saleEnabled
                    ? "Original price before discount (must be higher than sale price)"
                    : "Enable sale pricing to set original price"
                  }
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.01"
                  value={formData.weight}
                  onChange={(e) => handleInputChange('weight', e.target.value)}
                  placeholder="0.00"
                />
              </div>

              <div>
                <Label htmlFor="dimensions">Dimensions</Label>
                <Input
                  id="dimensions"
                  value={formData.dimensions}
                  onChange={(e) => handleInputChange('dimensions', e.target.value)}
                  placeholder="L x W x H (e.g., 10 x 5 x 3 cm)"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Inventory */}
        <Card>
          <CardHeader>
            <CardTitle>Inventory</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="sku">Product Code (SKU)</Label>
                <Input
                  id="sku"
                  value={formData.sku}
                  onChange={(e) => handleInputChange('sku', e.target.value)}
                  placeholder="e.g., PROD-001"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Unique identifier for inventory tracking
                </p>
              </div>

              <div>
                <Label htmlFor="barcode">Barcode/UPC</Label>
                <Input
                  id="barcode"
                  value={formData.barcode}
                  onChange={(e) => handleInputChange('barcode', e.target.value)}
                  placeholder="e.g., 123456789012"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Scannable barcode number
                </p>
              </div>

              <div>
                <Label htmlFor="quantity">Stock Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => handleInputChange('quantity', e.target.value)}
                  placeholder="0"
                  disabled={!formData.trackQuantity}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Current inventory count
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="trackQuantity"
                checked={formData.trackQuantity}
                onCheckedChange={(checked) => handleInputChange('trackQuantity', checked)}
              />
              <Label htmlFor="trackQuantity">Track quantity</Label>
            </div>
          </CardContent>
        </Card>

        {/* Images */}
        <Card>
          <CardHeader>
            <CardTitle>Product Images</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Existing Images */}
            {existingImages.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {existingImages.map((image, index) => (
                  <div key={index} className="relative group">
                    <Image
                      src={image.url}
                      alt={`Product image ${index + 1}`}
                      width={200}
                      height={128}
                      className="w-full h-32 object-cover rounded-lg border"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(image.url)}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload New Images */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
              <input
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                className="hidden"
                id="image-upload"
                disabled={uploadingImages}
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <div className="flex flex-col items-center">
                  {uploadingImages ? (
                    <Loader2 className="h-8 w-8 text-gray-400 animate-spin mb-2" />
                  ) : (
                    <ImageIcon className="h-8 w-8 text-gray-400 mb-2" />
                  )}
                  <span className="text-sm text-gray-600 font-medium">
                    {uploadingImages ? 'Uploading images...' : 'Click to upload product images'}
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    JPEG, PNG, WebP • Max 5MB each • Multiple files supported
                  </span>
                </div>
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => handleInputChange('isActive', checked)}
              />
              <Label htmlFor="isActive">Product is active</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isFeatured"
                checked={formData.isFeatured}
                onCheckedChange={(checked) => handleInputChange('isFeatured', checked)}
              />
              <Label htmlFor="isFeatured">Featured product</Label>
            </div>
          </CardContent>
        </Card>

        {/* SEO */}
        <Card>
          <CardHeader>
            <CardTitle>SEO</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="metaTitle">SEO Page Title</Label>
              <Input
                id="metaTitle"
                value={formData.metaTitle}
                onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                placeholder="Product Name - Your Store"
                maxLength={60}
              />
              <p className="text-xs text-gray-500 mt-1">
                Appears in search results and browser tabs (max 60 characters)
              </p>
            </div>

            <div>
              <Label htmlFor="metaDescription">SEO Description</Label>
              <Textarea
                id="metaDescription"
                value={formData.metaDescription}
                onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                placeholder="Brief description of this product for search engines..."
                rows={3}
                maxLength={160}
              />
              <p className="text-xs text-gray-500 mt-1">
                Appears in search results below the title (max 160 characters)
              </p>
            </div>

            <div>
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => handleInputChange('tags', e.target.value)}
                placeholder="tag1, tag2, tag3"
              />
              <p className="text-sm text-gray-500 mt-1">Separate tags with commas</p>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push('/dashboard/products')}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Update Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
