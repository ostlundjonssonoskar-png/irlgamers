"use client";

import { upload } from "@vercel/blob/client";
import { useState } from "react";

type ChannelProfileFormProps = {
  displayName: string;
  about: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  blobEnabled: boolean;
  action: (formData: FormData) => Promise<void>;
};

export function ChannelProfileForm({
  displayName,
  about,
  avatarUrl,
  bannerUrl,
  blobEnabled,
  action,
}: ChannelProfileFormProps) {
  const [avatar, setAvatar] = useState(avatarUrl ?? "");
  const [banner, setBanner] = useState(bannerUrl ?? "");
  const [message, setMessage] = useState("");

  async function uploadImage(kind: "avatar" | "banner", file: File | undefined) {
    if (!file) {
      return;
    }
    setMessage("Laddar upp…");
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
        clientPayload: kind,
      });
      if (kind === "avatar") {
        setAvatar(blob.url);
      } else {
        setBanner(blob.url);
      }
      setMessage("Bilden är uppladdad. Spara profilen för att visa den.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Uppladdningen misslyckades.");
    }
  }

  return (
    <form action={action} className="panel space-y-4 p-5">
      <h2 className="text-xl font-bold text-white">Kanalprofil</h2>
      <label className="block text-sm text-[var(--soft)]">
        Visningsnamn
        <input name="displayName" defaultValue={displayName} className="field mt-1" />
      </label>
      <label className="block text-sm text-[var(--soft)]">
        Om kanalen
        <textarea name="about" defaultValue={about} rows={4} maxLength={600} className="field mt-1" />
      </label>
      <label className="block text-sm text-[var(--soft)]">
        Avatar
        <input name="avatarUrl" value={avatar} onChange={(event) => setAvatar(event.target.value)} className="field mt-1" placeholder="https://…" />
      </label>
      {blobEnabled ? (
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => void uploadImage("avatar", event.target.files?.[0])}
        />
      ) : null}
      <label className="block text-sm text-[var(--soft)]">
        Banner
        <input name="bannerUrl" value={banner} onChange={(event) => setBanner(event.target.value)} className="field mt-1" placeholder="https://…" />
      </label>
      {blobEnabled ? (
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => void uploadImage("banner", event.target.files?.[0])}
        />
      ) : (
        <p className="text-xs text-[var(--muted)]">Klistra in en bildadress för avatar och banner. Filuppladdning kräver Blob-lagring.</p>
      )}
      {message ? <p className="text-sm text-[#8ea2cc]">{message}</p> : null}
      <button type="submit" className="btn-primary min-h-11 px-5">
        Spara profil
      </button>
    </form>
  );
}
