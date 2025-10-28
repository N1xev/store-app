'use client'
import { Suspense } from 'react'
import { VerifyForm } from "@/components/regVerify-form"
import { useSearchParams } from "next/navigation"

function VerifyContent() {
  const searchParams = useSearchParams()
  const email = searchParams.get("email") || ""

  return <VerifyForm email={email} />
}

export default function VerifyPage() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Suspense fallback={<div>Loading...</div>}>
        <VerifyContent />
      </Suspense>
    </div>
  )
}
