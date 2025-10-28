"use client"

import * as React from "react"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"

interface VerifyFormProps {
  email: string
}

export function VerifyForm({ email }: VerifyFormProps) {
  const [code, setCode] = useState("")
  const router = useRouter()

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()

    const res = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    })

    const data = await res.json()

    if (res.ok) {
      toast.success("Account verified successfully!")
      router.push("/login")
    } else {
      toast.error(data.error || "Invalid or expired code")
    }
  }

  return (
    <Card className="max-w-auto text-center mx-auto mt-10 p-6">
      <CardHeader>
        <CardTitle className="text-2xl">Verify your account</CardTitle>
        <CardDescription>
          We’ve sent a 6-digit code to <span className="font-medium">{email}</span>
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleVerify} >
        <CardContent className="grid gap-4 my-6">
          <Label  htmlFor="otp">Verification Code</Label>
          <InputOTP
            id="otp"
            maxLength={6}
            value={code}
            onChange={setCode}
          >
            <InputOTPGroup>
              {[...Array(6)].map((_, i) => (
                <InputOTPSlot key={i} index={i} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </CardContent>

        <CardFooter>
          <Button type="submit" className="w-full">
            Verify
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
