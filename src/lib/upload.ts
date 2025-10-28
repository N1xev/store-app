// Upload utility functions

export interface UploadResponse {
  files: {
    url: string
    originalName: string
  }[]
  message: string
}

export interface UploadError {
  error: string
}

// Upload files to the server
export async function uploadFiles(files: File[]): Promise<UploadResponse> {
  const formData = new FormData()
  
  files.forEach(file => {
    formData.append('files', file)
  })

  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    body: formData
  })

  if (!response.ok) {
    const errorData: UploadError = await response.json()
    throw new Error(errorData.error || 'Upload failed')
  }

  return await response.json()
}

// Delete a file from the server
export async function deleteFile(fileUrl: string): Promise<void> {
  const response = await fetch(`/api/admin/upload?url=${encodeURIComponent(fileUrl)}`, {
    method: 'DELETE'
  })

  if (!response.ok) {
    const errorData: UploadError = await response.json()
    throw new Error(errorData.error || 'Delete failed')
  }
}

// Validate file before upload
export function validateFile(file: File): { valid: boolean; error?: string } {
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type: ${file.type}. Only JPEG, PNG, WebP, and GIF are allowed.`
    }
  }

  // Check file size (max 5MB)
  const maxSize = 5 * 1024 * 1024 // 5MB in bytes
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large: ${file.name}. Maximum size is 5MB.`
    }
  }

  return { valid: true }
}

// Validate multiple files
export function validateFiles(files: File[]): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  files.forEach(file => {
    const validation = validateFile(file)
    if (!validation.valid && validation.error) {
      errors.push(validation.error)
    }
  })

  return {
    valid: errors.length === 0,
    errors
  }
}

// Create image preview URL
export function createImagePreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      if (e.target?.result) {
        resolve(e.target.result as string)
      } else {
        reject(new Error('Failed to create preview'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

// Format file size for display
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
