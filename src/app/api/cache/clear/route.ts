import { NextResponse } from "next/server";
import { clearCache } from "@/lib/cache";

export async function POST() {
  try {
    console.log("🧹 [Elite BI Cache] Manual Clear Initiated");
    clearCache();
    return NextResponse.json({
      success: true,
      message: "Cache cleared successfully"
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: "Failed to clear cache",
      error: error.message
    }, { status: 500 });
  }
}
