import { PrismaClient, User } from '@prisma/client'

const prisma = new PrismaClient()

async function makeAdmin(email: string): Promise<void> {
  try {
    // First check if user exists
    const existingUser: User | null = await prisma.user.findUnique({
      where: { email }
    })

    if (!existingUser) {
      console.log(`❌ User with email ${email} not found.`)
      console.log('The user needs to register/login first before being promoted to admin.')
      return
    }

    if (existingUser.role === 'ADMIN') {
      console.log(`ℹ️  User ${email} is already an admin.`)
      return
    }

    // Update user role to ADMIN
    const user: User = await prisma.user.update({
      where: { email },
      data: { role: 'ADMIN' }
    })

    console.log(`✅ User ${email} is now an admin`)
    console.log('User details:', {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      // updatedAt: user.updatedAt
    })
    console.log('\n📝 Next steps:')
    console.log('1. User should logout and login again to refresh their session')
    console.log('2. User can then access the admin dashboard at /dashboard')

  } catch (error) {
    const err = error as { message: string; code?: string }
    console.error('❌ Error making user admin:', err.message)

    if (err.code === 'P2025') {
      console.log('This usually means the user email was not found in the database.')
      console.log('Make sure the user has registered/logged in at least once.')
    }
  } finally {
    await prisma.$disconnect()
  }
}

// Get email from command line argument
const email: string | undefined = process.argv[2]

if (!email) {
  console.log('❌ Email address is required')
  console.log('')
  console.log('Usage: ts-node scripts/make-admin.ts <email>')
  console.log('Example: ts-node scripts/make-admin.ts admin@example.com')
  console.log('')
  console.log('Note: The user must have registered/logged in at least once before being promoted to admin.')
  process.exit(1)
}

// Validate email format
const emailRegex: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
if (!emailRegex.test(email)) {
  console.log('❌ Invalid email format')
  console.log('Please provide a valid email address.')
  process.exit(1)
}

console.log(`🔍 Looking for user with email: ${email}`)
makeAdmin(email)