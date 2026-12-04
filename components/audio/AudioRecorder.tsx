"use client"

import { useEffect, useRef, useState } from "react"
import { Mic, RotateCcw, Square } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

const MIME_CANDIDATES = ["audio/webm", "audio/mp4", "audio/ogg"]

// The level meter: this many bars, a new one every BAR_INTERVAL_MS, so the
// recent loudness scrolls past from right to left like in a chat voice note.
const BAR_COUNT = 36
const BAR_INTERVAL_MS = 70
const IDLE_BAR = 0.08

function pickMimeType() {
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported?.(type))
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

export function AudioRecorder({ onChange }: { onChange: (blob: File | null) => void }) {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [savedSeconds, setSavedSeconds] = useState(0)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const barsRef = useRef<(HTMLSpanElement | null)[]>([])
  const stopLiveRef = useRef<() => void>(() => {})

  // Stop everything if the form is closed while recording, so the microphone
  // is never left on.
  useEffect(() => () => stopLiveRef.current(), [])

  // Starts the timer and the level meter for a live stream; returns a cleanup.
  function startLiveFeedback(stream: MediaStream) {
    const startedAt = Date.now()
    setSeconds(0)
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250)

    let audioContext: AudioContext | null = null
    let frame = 0
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (Ctx) {
        audioContext = new Ctx()
        const analyser = audioContext.createAnalyser()
        analyser.fftSize = 512
        audioContext.createMediaStreamSource(stream).connect(analyser)
        const samples = new Uint8Array(analyser.fftSize)
        const history = new Array<number>(BAR_COUNT).fill(IDLE_BAR)
        let lastPush = 0
        let peak = 0

        const draw = (now: number) => {
          analyser.getByteTimeDomainData(samples)
          let sum = 0
          for (const sample of samples) {
            const centred = (sample - 128) / 128
            sum += centred * centred
          }
          // Loudness of this instant; keep the loudest bit between pushes.
          peak = Math.max(peak, Math.sqrt(sum / samples.length))
          if (now - lastPush >= BAR_INTERVAL_MS) {
            lastPush = now
            history.push(Math.min(1, Math.max(IDLE_BAR, peak * 3.2)))
            history.shift()
            peak = 0
            history.forEach((level, i) => {
              const bar = barsRef.current[i]
              if (bar) bar.style.transform = `scaleY(${level})`
            })
          }
          frame = requestAnimationFrame(draw)
        }
        frame = requestAnimationFrame(draw)
      }
    } catch {
      // No Web Audio: the timer and the recording dot still show it's live.
    }

    return () => {
      clearInterval(timer)
      cancelAnimationFrame(frame)
      void audioContext?.close().catch(() => {})
    }
  }

  async function startRecording() {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMimeType()
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []

      const stopFeedback = startLiveFeedback(stream)
      stopLiveRef.current = () => {
        stopFeedback()
        stream.getTracks().forEach((track) => track.stop())
      }

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType ?? "audio/webm" })
        const file = new File([blob], `voice-note.${mimeType?.includes("mp4") ? "m4a" : "webm"}`, {
          type: blob.type,
        })
        setAudioUrl(URL.createObjectURL(blob))
        onChange(file)
        stopLiveRef.current()
        stopLiveRef.current = () => {}
      }

      recorder.start()
      recorderRef.current = recorder
      setRecording(true)
    } catch {
      setError("Microphone access was denied or isn't available.")
    }
  }

  function stopRecording() {
    setSavedSeconds(seconds)
    recorderRef.current?.stop()
    setRecording(false)
  }

  function reRecord() {
    setAudioUrl(null)
    onChange(null)
  }

  return (
    <div className="space-y-2">
      <Label>Voice note (optional)</Label>
      {recording ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-3" role="status" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-destructive opacity-70 motion-safe:animate-ping" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-destructive" />
            </span>
            <span className="text-sm font-semibold">Recording…</span>
            <span className="ml-auto text-sm font-semibold tabular-nums">{formatDuration(seconds)}</span>
          </div>

          {/* Live level meter: it moves with your voice, so you can see you're being heard. */}
          <div className="mt-3 flex h-10 items-center gap-[3px]" aria-hidden>
            {Array.from({ length: BAR_COUNT }, (_, i) => (
              <span
                key={i}
                ref={(el) => {
                  barsRef.current[i] = el
                }}
                className="h-full flex-1 origin-center rounded-full bg-destructive/80"
                style={{ transform: `scaleY(${IDLE_BAR})` }}
              />
            ))}
          </div>

          <Button type="button" variant="outline" className="mt-3 w-full" onClick={stopRecording}>
            <Square className="h-4 w-4 fill-current" />
            Stop recording
          </Button>
        </div>
      ) : !audioUrl ? (
        <Button type="button" variant="outline" className="w-full" onClick={startRecording}>
          <Mic className="h-4 w-4" />
          Record a voice note
        </Button>
      ) : (
        <div className="rounded-2xl border bg-card p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Mic className="h-3.5 w-3.5" />
            </span>
            <audio controls src={audioUrl} className="h-9 min-w-0 flex-1" />
            <Button type="button" variant="ghost" size="icon" onClick={reRecord} aria-label="Re-record">
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Voice note recorded · {formatDuration(savedSeconds)}</p>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
