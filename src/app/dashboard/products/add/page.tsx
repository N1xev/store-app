'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Upload, X, AlertCircle } from 'lucide-react'
import { adminApi, ApiError } from '@/lib/api'
import { Category, CreateProductData } from '@/types'

interface ProductFormData extends CreateProductData {
  saleEnabled: boolean
}

export default function AddProductPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadedImages, setUploadedImages] = useState<Array<{ url: string; file?: File }>>([])
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    slug: '',
    description: '',
    shortDescription: '',
    price: 0,
    comparePrice: 0,
    stock: 0,
    sku: '',
    categoryId: '',
    isActive: true,
    isFeatured: false,
    images: [],
    saleEnabled: false
  })

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      const data = await adminApi.categories.getAll({ isActive: 'true' })
      setCategories(data)
    } catch (err) {
      console.error('Error loading categories:', err)
    }
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  const handleNameChange = (name: string) => {
    setFormData(prev => ({
      ...prev,
      name,
      slug: generateSlug(name)
    }))
  }

  const handleImageUpload = async (files: FileList) => {
    try {
      const fileArray = Array.from(files)
      const uploadResponse = await adminApi.uploadFiles(fileArray)

      const newImages = uploadResponse.files.map((file: { url: string }, index: number) => ({
        url: file.url,
        alt: formData.name,
        sortOrder: uploadedImages.length + index,
        isPrimary: uploadedImages.length === 0 && index === 0
      }))

      setUploadedImages(prev => [...prev, ...newImages])
    } catch (err) {
      console.error('Error uploading images:', err)
      alert(err instanceof ApiError ? err.message : 'Failed to upload images')
    }
  }

  const removeImage = async (index: number) => {
    const image = uploadedImages[index]
    try {
      await adminApi.deleteFile(image.url)
      setUploadedImages(prev => prev.filter((_, i) => i !== index))
    } catch (err) {
      console.error('Error deleting image:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Comprehensive form validation
    if (!formData.name.trim()) {
      setError('Product name is required')
      return
    }

    if (!formData.price || formData.price <= 0) {
      setError('Valid price is required and must be greater than 0')
      return
    }

    // Validate sale pricing
    if (formData.saleEnabled) {
      if (!formData.comparePrice || formData.comparePrice <= 0) {
        setError('Regular price is required when sale pricing is enabled')
        return
      }

      if (formData.comparePrice <= formData.price) {
        setError('Regular price must be higher than sale price')
        return
      }
    }

    if (!formData.categoryId) {
      setError('Please select a category')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const productData: CreateProductData = {
        name: formData.name,
        slug: formData.slug,
        description: formData.description,
        shortDescription: formData.shortDescription,
        price: formData.price,
        comparePrice: formData.saleEnabled && formData.comparePrice ? formData.comparePrice : undefined,
        stock: formData.stock,
        sku: formData.sku,
        barcode: formData.barcode,
        weight: formData.weight,
        dimensions: formData.dimensions,
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        metaTitle: formData.metaTitle,
        metaDescription: formData.metaDescription,
        categoryId: formData.categoryId,
        images: uploadedImages.map((img, index) => ({
          url: img.url,
          alt: formData.name,
          sortOrder: index,
          isPrimary: index === 0
        }))
      }

      await adminApi.products.create(productData)
      router.push('/dashboard/products')

    } catch (err) {
      console.error('Error creating product:', err)
      setError(err instanceof ApiError ? err.message : 'Failed to create product')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/products">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Add New Product</h1>
          <p className="text-gray-600">Create a new product for your store</p>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="flex items-center space-x-2 py-4">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <span className="text-red-800">{error}</span>
          </CardContent>
        </Card>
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
                <label className="block text-sm font-medium mb-2">
                  Product Name *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Enter product name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Slug *
                </label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                  placeholder="product-slug"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter product description"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                rows={4}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Short Description
              </label>
              <Input
                value={formData.shortDescription || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, shortDescription: e.target.value }))}
                placeholder="Brief description for product cards"
              />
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
                  setFormData(prev => ({
                    ...prev,
                    saleEnabled: checked,
                    comparePrice: checked ? prev.comparePrice : 0
                  }))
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
                  onChange={(e) => setFormData(prev => ({ ...prev, price: Number(e.target.value) }))}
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
                  value={formData.comparePrice || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, comparePrice: Number(e.target.value) || 0 }))}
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
                  value={formData.sku || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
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
                  value={formData.barcode || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, barcode: e.target.value }))}
                  placeholder="e.g., 123456789012"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Scannable barcode number
                </p>
              </div>

              <div>
                <Label htmlFor="stock">Stock Quantity *</Label>
                <Input
                  id="stock"
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) => setFormData(prev => ({ ...prev, stock: Number(e.target.value) }))}
                  placeholder="0"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Current inventory count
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
                  min="0"
                  value={formData.weight || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, weight: Number(e.target.value) || undefined }))}
                  placeholder="0.00"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Product weight for shipping calculations
                </p>
              </div>
              <div>
                <Label htmlFor="dimensions">Dimensions (L×W×H)</Label>
                <Input
                  id="dimensions"
                  value={formData.dimensions || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, dimensions: e.target.value }))}
                  placeholder="e.g., 10×5×3 cm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Product dimensions for shipping
                </p>
              </div>
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <select
                id="category"
                value={formData.categoryId}
                onChange={(e) => setFormData(prev => ({ ...prev, categoryId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Select the product category for organization
                </p>
              </div>
          </CardContent>
        </Card>

        {/* Images */}
        <Card>
          <CardHeader>
            <CardTitle>Product Images</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <p className="text-sm text-gray-600">
                  Click to upload images or drag and drop
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  PNG, JPG, WebP up to 5MB each
                </p>
              </label>
            </div>

            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {uploadedImages.map((image, index) => (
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
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    {index === 0 && (
                      <div className="absolute bottom-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                        Primary
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* SEO & Metadata */}
        <Card>
          <CardHeader>
            <CardTitle>SEO & Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="metaTitle">SEO Page Title</Label>
              <Input
                id="metaTitle"
                value={formData.metaTitle || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, metaTitle: e.target.value }))}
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
                value={formData.metaDescription || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, metaDescription: e.target.value }))}
                placeholder="Brief description of this product for search engines..."
                rows={3}
                maxLength={160}
              />
              <p className="text-xs text-gray-500 mt-1">
                Appears in search results below the title (max 160 characters)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                  className="rounded"
                />
                <label htmlFor="isActive" className="text-sm font-medium">
                  Active (visible in store)
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isFeatured"
                  checked={formData.isFeatured}
                  onChange={(e) => setFormData(prev => ({ ...prev, isFeatured: e.target.checked }))}
                  className="rounded"
                />
                <label htmlFor="isFeatured" className="text-sm font-medium">
                  Featured product
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center space-x-4">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create Product'}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard/products">
              Cancel
            </Link>
          </Button>
        </div>
      </form>
    </div>
  )
}