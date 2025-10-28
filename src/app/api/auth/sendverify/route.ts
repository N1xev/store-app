import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(req: NextRequest) {
  const { email, code } = await req.json();

  if (!email || !code) {
    return NextResponse.json({ error: "Missing email or code" }, { status: 400 });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASS,
    },
  });

  try {
 await transporter.sendMail({
  from: `"ibtisam Fashion Designer" <${process.env.GMAIL_USER}>`,
  to: email,
  subject: "Verify your account",
  html: `
    <div style="font-family: 'Cairo', Arial, sans-serif; background: #fefefe; padding: 60px 50px; border-radius: 16px; max-width: 540px; margin: auto; box-shadow: 0 15px 40px rgba(0,0,0,0.08); border: 1px solid #ddd; text-align: right; direction: rtl;">
  <h2 style="color: #111; text-align: center; font-size: 30px; margin-bottom: 25px;">مرحبًا بك في إبتسام فاشون ديزاينر</h2>
  <p style="font-size: 18px; color: #333; text-align: center; line-height: 1.9;">
    أهلًا وسهلًا بك 👋<br/>
    شكرًا لانضمامك إلينا! يرجى استخدام رمز التحقق التالي لتفعيل حسابك بأمان.
  </p>
  <div style="text-align: center; margin: 50px 0;">
    <span style="display: inline-block; background: linear-gradient(135deg, #0d0d0d 0%, #444 100%); color: #000000; font-size: 30px; font-weight: 700; letter-spacing: 10px; padding: 22px 55px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
      ${code}
    </span>
  </div>
  <p style="font-size: 16px; color: #555; text-align: center;">
    إذا لم تطلب رمز التحقق، يمكنك تجاهل هذه الرسالة بأمان.
  </p>
  <p style="font-size: 13px; color: #aaa; text-align: center; margin-top: 60px; border-top: 1px solid #eee; padding-top: 20px;">
    &copy; ${new Date().getFullYear()} إبتسام فاشون ديزاينر - جميع الحقوق محفوظة.
  </p>
</div>  `,
});


    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
  }
}
