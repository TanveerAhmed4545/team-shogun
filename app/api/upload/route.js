import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

import { checkRateLimit } from "@/lib/utils/rate-limit";
import { detectImageType } from "@/lib/utils/safe-content";

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.status !== "active") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Rate Limiting: Max 5 uploads per minute per user
    const isAllowed = await checkRateLimit(`upload_${session.user.id}`, 5, 60000);
    if (!isAllowed) {
      return NextResponse.json({ message: "Too many upload requests. Try again in a minute." }, { status: 429 });
    }

    const formData = await req.formData();
    const file = formData.get("image");

    if (!file || typeof file === "string") {
      return NextResponse.json({ message: "No image provided" }, { status: 400 });
    }

    // Security validation: file size limit (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ message: "File size exceeds 5MB limit" }, { status: 400 });
    }

    // Security validation: strict image MIME type allowlist
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (!allowedMimeTypes.includes(file.type)) {
      return NextResponse.json({ message: "Invalid image format. Allowed: JPEG, PNG, WEBP, GIF, AVIF" }, { status: 400 });
    }

    // Convert file to base64 for ImgBB
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    if (!detectImageType(buffer)) {
      return NextResponse.json({ message: "This file is not a valid image" }, { status: 400 });
    }
    const base64 = buffer.toString("base64");

    // Upload to ImgBB
    const imgbbForm = new URLSearchParams();
    imgbbForm.append("key", process.env.IMGBB_API_KEY);
    imgbbForm.append("image", base64);

    const imgbbRes = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: imgbbForm,
    });

    const imgbbData = await imgbbRes.json();

    if (!imgbbData.success) {
      console.error("ImgBB upload failed:", imgbbData?.error?.message);
      return NextResponse.json(
        { message: "Image upload failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: imgbbData.data.display_url,
      thumb: imgbbData.data.thumb?.url || imgbbData.data.display_url,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { message: "Upload failed" },
      { status: 500 }
    );
  }
}
