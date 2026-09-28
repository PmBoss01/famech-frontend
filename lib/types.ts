export type Role = "owner" | "mechanic"
export type ServiceCategory = "mechanic" | "vulcanizer" | "towing"
export type OwnerVerificationStatus = "unverified" | "pending" | "approved" | "rejected"

export interface User {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  role: Role
  phone_number: string
  avatar: string | null
  notifications_enabled: boolean
  location_enabled: boolean
  rating_avg: string | null
  rating_count: number
  verification_status: OwnerVerificationStatus
  last_login: string | null
  date_joined: string
}

export interface MechanicProfile {
  id: string
  service_category: ServiceCategory
  business_name: string
  bio: string
  specialties: string[]
  years_experience: number | null
  latitude: string
  longitude: string
  location_landmark: string
  service_radius_km: number
  is_available: boolean
  is_verified: boolean
  id_document: string | null
}

export interface NearbyProvider {
  id: string
  business_name: string
  service_category: ServiceCategory
  latitude: string
  longitude: string
  location_landmark: string
  distance_km: number
  rating_avg: string | null
  rating_count: number
}

export interface IdentityVerification {
  id: string
  ghana_card_front: string | null
  ghana_card_back: string | null
  drivers_licence: string | null
  status: "pending" | "approved" | "rejected"
  rejection_reason: string
  created_at: string
  updated_at: string
}

export type RequestStatus = "pending" | "accepted" | "completed" | "cancelled"
export type JobStatus = "pending" | "accepted" | "declined" | "completed" | "cancelled"

export interface JobOfferSummary {
  id: string
  mechanic_name: string
  mechanic_verified: boolean
  mechanic_rating_avg: string | null
  mechanic_rating_count: number
  status: JobStatus
  price: string | null
  rated_by_me: boolean
}

export interface ServiceRequest {
  id: string
  owner: string
  service_category: ServiceCategory
  description: string
  latitude: string
  longitude: string
  location_landmark: string
  photo: string | null
  audio: string | null
  vehicle_make: string
  vehicle_model: string
  vehicle_year: number | null
  status: RequestStatus
  jobs: JobOfferSummary[]
  created_at: string
}

export interface RequestSummary {
  id: string
  service_category: ServiceCategory
  description: string
  latitude: string
  longitude: string
  location_landmark: string
  photo: string | null
  audio: string | null
  vehicle_make: string
  vehicle_model: string
  vehicle_year: number | null
}

export interface Job {
  id: string
  request: RequestSummary
  mechanic: User
  status: JobStatus
  price: string | null
  responded_at: string | null
  completed_at: string | null
  rated_by_me: boolean
  is_paid: boolean
  created_at: string
}

export interface Rating {
  id: string
  score: number
  comment: string
  created_at: string
}

export interface PaymentInit {
  reference: string
  amount: string
  public_key: string
}

export type MessageSender = "user" | "admin"

export interface SupportMessage {
  id: string
  sender: MessageSender
  body: string
  read_by_user: boolean
  created_at: string
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
