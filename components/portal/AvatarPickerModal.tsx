"use client"

import { useState } from "react"
import { Loader2, Upload } from "lucide-react"

import { Modal } from "@/components/ui/modal"
import { clearAvatar, uploadAvatar } from "@/lib/auth"
import { compressImage } from "@/lib/image"
import type { User } from "@/lib/types"

const PRESETS = Array.from({ length: 6 }, (_, i) => `/avatars/preset-${i + 1}.png`)

export function AvatarPickerModal({
  open,
  onClose,
  onUpdated,
}: {
  open: boolean
  onClose: () => void
  onUpdated: (user: User) => void
}) {
  const [busy, setBusy] = useState(false)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setBusy(true)
    try {
      const compressed = await compressImage(file)
      onUpdated(await uploadAvatar(compressed))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  async function handlePreset(url: string) {
    setBusy(true)
    try {
      const blob = await fetch(url).then((r) => r.blob())
      const file = new File([blob], "avatar.png", { type: blob.type || "image/png" })
      onUpdated(await uploadAvatar(file))
      onClose()
    } finally {
      setBusy(false)
    }
  }

  async function handleDefault() {
    setBusy(true)
    try {
      onUpdated(await clearAvatar())
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Change photo">
      <div className="space-y-5">
        <label
          htmlFor="avatar_upload"
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed py-4 text-sm font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Upload className="h-4 w-4" />
          Upload a photo
        </label>
        <input
          id="avatar_upload"
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={handleFileChange}
        />

        <div>
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Or choose an avatar</p>
          <div className="grid grid-cols-6 gap-2">
            {PRESETS.map((url) => (
              <button
                key={url}
                onClick={() => handlePreset(url)}
                disabled={busy}
                className="aspect-square overflow-hidden rounded-full border-2 border-transparent transition-colors hover:border-primary"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleDefault}
          disabled={busy}
          className="w-full text-center text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
        >
          Use default (your name initial)
        </button>

        {busy && (
          <div className="flex justify-center">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
    </Modal>
  )
}
