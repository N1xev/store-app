import { NextResponse } from "next/server"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export async function POST(req: Request) {
  try {
    const { email, code } = await req.json()

    if (!email || !code) {
      return NextResponse.json({ error: "Missing email or code" }, { status: 400 })
    }

    // هنا بندور في Verification مباشرة (مفيش User لسه)
    const verification = await prisma.verification.findFirst({
      where: {
        email,
        code,
        expiresAt: { gt: new Date() },
        verified: false,
      },
    })

    if (!verification) {
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 400 })
    }

    // ❗❗ التعديل هنا: بنخلق الـ User دلوقتي بعد تأكيد الكود
    const user = await prisma.user.create({
      data: {
        name: verification.name || '', // احتياط لو null
        email: verification.email,
        password: verification.password || '',
      },
    })

    // و بنعلم ان الـ Verification اتحقق
    await prisma.verification.update({
      where: { id: verification.id },
      data: { verified: true },
    })

    return NextResponse.json({ success: true, user }, { status: 201 })

  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}

