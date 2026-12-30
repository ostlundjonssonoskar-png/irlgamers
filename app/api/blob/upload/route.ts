import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { blobUploadsEnabled } from "@/lib/urls";

const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/vnd.apple.mpegurl",
  "application/x-mpegURL",
  "application/mpegurl",
];

export async function POST(request: Request): Promise<NextResponse> {
  if (!blobUploadsEnabled()) {
    return NextResponse.json(
      { error: "Filuppladdning är inte konfigurerad." },
      { status: 503 },
    );
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const user = await getSessionUser();
        if (!user) {
          throw new Error("Logga in för att ladda upp filer.");
        }

        const channelImage = clientPayload === "avatar" || clientPayload === "banner";
        if (!channelImage && !user.isAdmin) {
          throw new Error("Endast administratörer kan ladda upp filer.");
        }

        const kind = channelImage ? clientPayload : clientPayload === "poster" ? "poster" : "video";
        return {
          allowedContentTypes: kind === "video" ? VIDEO_TYPES : POSTER_TYPES,
          addRandomSuffix: true,
          maximumSizeInBytes:
            kind === "video" ? 5 * 1024 * 1024 * 1024 : 8 * 1024 * 1024,
          tokenPayload: JSON.stringify({ userId: user.id, kind }),
        };
      },
      onUploadCompleted: async () => {
        // The admin form stores the returned URL on the film record.
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Uppladdningen misslyckades." },
      { status: 400 },
    );
  }
}
