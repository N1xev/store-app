import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir, unlink } from 'fs/promises'
import { join } from 'path'
import { checkAdminAuth, createAuthResponse } from '@/lib/auth-utils'

// Helper function to generate unique filename
function generateFileName(originalName: string): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 15)
  const extension = originalName.split('.').pop()
  return `${timestamp}-${random}.${extension}`
}

// Helper function to validate file type
function isValidImageType(file: File): boolean {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
  return allowedTypes.includes(file.type)
}

// Helper function to validate file size (max 5MB)
function isValidFileSize(file: File): boolean {
  const maxSize = 5 * 1024 * 1024 // 5MB in bytes
  return file.size <= maxSize
}

// POST /api/admin/upload - Upload image files
export async function POST(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const uploadedFiles: { url: string; originalName: string }[] = []
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'products')

    // Ensure upload directory exists
    try {
      await mkdir(uploadDir, { recursive: true })
    } catch {
      // Directory might already exist, ignore error
    }

    for (const file of files) {
      // Validate file type
      if (!isValidImageType(file)) {
        return NextResponse.json(
          { error: `Invalid file type: ${file.type}. Only JPEG, PNG, WebP, and GIF are allowed.` },
          { status: 400 }
        )
      }

      // Validate file size
      if (!isValidFileSize(file)) {
        return NextResponse.json(
          { error: `File too large: ${file.name}. Maximum size is 5MB.` },
          { status: 400 }
        )
      }

      // Generate unique filename
      const fileName = generateFileName(file.name)
      const filePath = join(uploadDir, fileName)

      // Convert file to buffer and save
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)
      await writeFile(filePath, buffer)

      // Add to uploaded files list
      uploadedFiles.push({
        url: `/uploads/products/${fileName}`,
        originalName: file.name
      })
    }

    return NextResponse.json({
      message: 'Files uploaded successfully',
      files: uploadedFiles
    })

  } catch (error) {
    console.error('Error uploading files:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// DELETE /api/admin/upload - Delete uploaded file
export async function DELETE(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth()
    const authResponse = createAuthResponse(authResult)

    if ('error' in authResponse) {
      return NextResponse.json({ error: authResponse.error }, { status: authResponse.status })
    }

    const { searchParams } = new URL(request.url)
    const fileUrl = searchParams.get('url')

    if (!fileUrl) {
      return NextResponse.json({ error: 'File URL is required' }, { status: 400 })
    }

    // Extract filename from URL
    const fileName = fileUrl.split('/').pop()
    if (!fileName) {
      return NextResponse.json({ error: 'Invalid file URL' }, { status: 400 })
    }

    const filePath = join(process.cwd(), 'public', 'uploads', 'products', fileName)

    try {
      await unlink(filePath)
      return NextResponse.json({ message: 'File deleted successfully' })
    } catch (err) {
      // File might not exist, return success anyway
      console.log('File deletion warning:', err)
      return NextResponse.json({ message: 'File deleted successfully' })
    }

  } catch (error) {
    console.error('Error deleting file:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
