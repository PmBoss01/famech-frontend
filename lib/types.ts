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
  two_factor_enabled: boolean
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
  working_hours: WorkingHours
  use_schedule: boolean
  // False only when a schedule is on and right now is outside it.
  is_open_now: boolean
  // Mobile Money payout details; payout_ready = Paystack accepted them, so owners can pay in app.
  payout_network: PayoutNetwork | ""
  payout_number: string
  payout_account_name: string
  payout_ready: boolean
  // The current platform commission rate (%), set by FOMEC in the admin.
  commission_percent: string
}

export type PayoutNetwork = "mtn" | "vodafone" | "airteltigo"
export type PaymentState = "none" | "awaiting" | "paid"
export type PaymentMethod = "in_app" | "cash" | ""

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"
export interface DayHours {
  enabled: boolean
  start: string
  end: string
}
export type WorkingHours = Partial<Record<Weekday, DayHours>>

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
  avatar: string | null
}

export interface IdentityVerification {
  id: string
  ghana_card_front: string | null
  ghana_card_back: string | null
  drivers_licence: string | null
  supporting_document: string | null
  status: "pending" | "approved" | "rejected"
  rejection_reason: string
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type RequestStatus = "pending" | "accepted" | "completed" | "cancelled"
export type JobStatus = "queued" | "pending" | "expired" | "taken" | "accepted" | "declined" | "completed" | "cancelled"

export interface JobOfferSummary {
  id: string
  // When this provider's window to accept runs out; null once they've answered.
  expires_at: string | null
  offered_at: string | null
  payment_state: PaymentState
  payment_method: PaymentMethod
  provider_payout_ready: boolean
  mechanic_profile_id: string | null
  // For the owner before paying: the promo that'll reduce FOMEC's fee on this job.
  promo_preview: { code: string; discount: string } | null
  discount_amount: string
  mechanic_avatar: string | null
  // Only once the provider has accepted.
  mechanic_phone: string | null
  mechanic_latitude: string | null
  mechanic_longitude: string | null
  mechanic_location_at: string | null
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
  // Every photo on the request (up to six), in order.
  photo_urls: string[]
  audio: string | null
  vehicle_make: string
  vehicle_model: string
  vehicle_year: number | null
  status: RequestStatus
  jobs: JobOfferSummary[]
  // null once the request is accepted/completed/cancelled.
  search_state: "searching" | "exhausted" | null
  cancel_reason: string
  // When the owner last changed the details after sending; null if never.
  edited_at: string | null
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
  photo_urls: string[]
  edited_at: string | null
  audio: string | null
  vehicle_make: string
  vehicle_model: string
  vehicle_year: number | null
}

export interface Job {
  id: string
  request: RequestSummary
  // Straight-line km from the provider's base to the request; null if unknown.
  distance_km: number | null
  // Response deadline for an unanswered request; null once answered.
  expires_at: string | null
  // When this request was put in front of the provider (the timer counts up from here).
  offered_at: string | null
  // Only present once the provider has accepted the job.
  owner_name: string | null
  owner_phone: string | null
  owner_avatar: string | null
  // Why the owner cancelled, when they did.
  cancel_reason: string
  commission_percent: string
  payment_state: PaymentState
  payment_method: PaymentMethod
  settled_amount: string | null
  commission_amount: string | null
  discount_amount: string
  amount_disputed: boolean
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

export interface GuestSupportMessage extends SupportMessage {
  conversation_token: string
  guest_name: string
  guest_email: string
}

export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface Earnings {
  today: string
  week: string
  month: string
  all_time: string
  jobs_completed: number
  commission_percent: string
  commission_all_time: string
  commission_month: string
  net_all_time: string
  net_month: string
  // Finished jobs the owner hasn't paid for yet.
  awaiting_payment: string
  // Commission owed from cash jobs, and the point at which new jobs are blocked.
  owed_balance: string
  owed_limit: string
  daily: { date: string; amount: string; jobs: number }[]
  recent: {
    id: string
    description: string
    price: string | null
    completed_at: string
    owner_name: string
    payment_state: PaymentState
    payment_method: PaymentMethod
    commission: string
  }[]
}

export interface CommissionBalance {
  owed: string
  limit: string
  blocked: boolean
  commission_percent: string
  entries: { id: string; amount: string; kind: string; created_at: string }[]
}

export interface ReceivedRatings {
  average: string | null
  count: number
  // True when there are no real reviews yet and the average is just FOMEC's verification star.
  is_baseline: boolean
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>
  results: {
    id: string
    score: number
    comment: string
    created_at: string
    rater_name: string
    job_description: string
  }[]
}

export interface JobChatMessage {
  id: string
  body: string
  sender_name: string
  is_mine: boolean
  created_at: string
}
