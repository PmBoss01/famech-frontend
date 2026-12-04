import type { JobRoute } from "@/lib/routes"

export interface TrackedProvider {
  lat: number
  lon: number
  name: string
  avatar: string | null
}

export interface TrackingMapProps {
  owner: { lat: number; lon: number }
  ownerAvatar: string | null
  ownerInitial: string
  provider: TrackedProvider | null
  // Pin and route colour for the provider; the owner's own pin is always green.
  providerColor?: string
  // Pin colour for the owner/customer (green on the owner's own screens).
  ownerColor?: string
  // The road route from the provider to the customer, when the server has one.
  route?: JobRoute | null
}
