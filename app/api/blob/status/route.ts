import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { blobUploadsEnabled } from "@/lib/urls";

export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Ingen behörighet." }, { status: 403 });
  }

  return NextResponse.json({ enabled: blobUploadsEnabled() });
}
