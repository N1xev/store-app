import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixUserCreation() {
  try {
    console.log('🔍 Checking database for user issues...')

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email: 'alasamouly@gmail.com' },
      select: { id: true, email: true, name: true, role: true }
    })

    if (user) {
      console.log('✅ User exists:', user)
    } else {
      console.log('❌ User not found, creating user...')

      // Check for pending verifications
      const pendingVerifications = await prisma.verification.findMany({
        where: { email: 'alasamouly@gmail.com' }
      })

      console.log('📋 Pending verifications:', pendingVerifications)

      if (pendingVerifications.length > 0) {
        console.log('🧹 Cleaning up pending verifications...')
        await prisma.verification.deleteMany({
          where: { email: 'alasamouly@gmail.com' }
        })
      }

      // Create the user
      const newUser = await prisma.user.create({
        data: {
          name: 'Alaa Samouly',
          email: 'alasamouly@gmail.com',
          password: '',
          avatar: null,
          provider: 'google',
          role: 'USER'
        }
      })

      console.log('✅ User created successfully:', newUser)
    }

    // Check cart tables
    console.log('🛒 Checking cart tables...')
    const cart = await prisma.cart.findUnique({
      where: { userId: user?.id },
      include: { items: true }
    })

    if (!cart) {
      console.log('🛒 Creating cart for user...')
      const newCart = await prisma.cart.create({
        data: { userId: user!.id }
      })
      console.log('✅ Cart created:', newCart)
    } else {
      console.log('✅ Cart already exists:', cart)
    }

  } catch (error) {
    console.error('❌ Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixUserCreation()