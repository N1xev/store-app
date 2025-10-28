import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { name, email, password } = body

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    // لو فيه User موجود بالفعل - نفس القديم
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 409 })
    }

    
    const existingPending = await prisma.verification.findFirst({
      where: { email, verified: false, expiresAt: { gt: new Date() } },
    })
    if (existingPending) {
      return NextResponse.json({ error: 'Pending verification already exists' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const code = Math.floor(100000 + Math.random() * 900000).toString()

    await prisma.verification.create({
      data: {
        code,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        email,
        name,
        password: hashedPassword,
      },
    })

    const emailRes = await fetch(`${process.env.NEXT_PUBLIC_URL}/api/auth/sendverify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    })
    if (!emailRes.ok) {
      throw new Error('Failed to send verification email')
    }

    return NextResponse.json({ success: true }, { status: 200 })

  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

