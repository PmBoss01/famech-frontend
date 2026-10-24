import Link from "next/link"

import { Logo } from "@/components/brand/Logo"
import { ThemeToggle } from "@/components/theme-toggle"

export const metadata = {
  title: "Terms and Conditions — FOMEC",
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={32} />
            <span className="text-lg font-bold tracking-tight">FOMEC</span>
          </Link>
          <ThemeToggle className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-accent hover:text-accent-foreground" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-2xl font-bold tracking-tight">Terms and Conditions</h1>
        <p className="mt-1 text-sm text-muted-foreground">Last updated: 27 September 2026</p>

        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
          These terms apply to everyone who creates a FOMEC account — car owners looking for roadside help, and
          mechanics, vulcanizers, and tow operators offering it. Sections 1–5 apply to everyone; sections 6 and 7 are
          specific to car owners and service providers respectively.
        </p>

        <ol className="mt-8 space-y-8">
          <li>
            <h2 className="text-lg font-bold tracking-tight">1. What FOMEC is</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              FOMEC (Find On-road Mechanical &amp; Emergency Care) is a platform that connects car owners with
              independent mechanics, vulcanizers, and towing operators in Ghana. FOMEC does not itself repair
              vehicles, tow cars, or fix tyres — the actual work is carried out by independent service providers who
              use the platform to find and accept jobs. FOMEC is responsible for the platform connecting you; each
              service provider is responsible for the quality, safety, and outcome of their own work.
            </p>
          </li>

          <li>
            <h2 className="text-lg font-bold tracking-tight">2. Your account and information</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              You agree to provide accurate information when creating and using your account, and to keep it up to
              date. FOMEC may ask for additional identifying documents at any time to verify who you are, and may
              suspend or remove accounts that provide false information, are used fraudulently, or otherwise breach
              these terms.
            </p>
          </li>

          <li>
            <h2 className="text-lg font-bold tracking-tight">3. Location sharing</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              FOMEC&apos;s core purpose is connecting nearby people, which only works if we know roughly where you are.
              By using the platform you agree to share your location with FOMEC, and — once a job request and a
              service provider are matched — with each other, so the provider can reach the owner&apos;s location and
              the owner can see who is on their way.
            </p>
          </li>

          <li>
            <h2 className="text-lg font-bold tracking-tight">4. Payments and commission</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Payments for completed jobs are processed through the platform. FOMEC deducts a commission from each
              payment as the fee for providing the platform, matching, and payment infrastructure that made the job
              possible. The remaining amount is the service provider&apos;s earnings for the work performed. Current
              commission rates and fees are shown in the app before you confirm a payment.
            </p>
          </li>

          <li>
            <h2 className="text-lg font-bold tracking-tight">5. Changes, suspension, and law</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              FOMEC may update these terms from time to time; continuing to use the platform after an update means
              you accept the revised terms. FOMEC may suspend or terminate any account that breaches these terms,
              misuses the platform, or puts other users at risk. These terms are governed by the laws of the
              Republic of Ghana.
            </p>
          </li>

          <li id="owner">
            <h2 className="text-lg font-bold tracking-tight">6. Additional terms for car owners</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted-foreground">
              <li>
                You may be asked to provide identifying documents — such as a Ghana Card, driver&apos;s licence, or
                vehicle registration — to verify your identity and your connection to the vehicle needing service,
                including if a dispute arises over a job.
              </li>
              <li>
                You agree to pay the price agreed with your service provider for completed work, processed through
                the platform, which includes FOMEC&apos;s commission as described in section 4.
              </li>
              <li>
                Your location is shared with FOMEC and with the service provider matched to your request, so they
                can find you (see section 3).
              </li>
            </ul>
          </li>

          <li id="provider">
            <h2 className="text-lg font-bold tracking-tight">7. Additional terms for service providers</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted-foreground">
              <li>
                Before you can accept jobs, you&apos;ll need to provide identifying and verification documents — such
                as a Ghana Card and any trade licence, certification, or business registration relevant to your
                service — so FOMEC can confirm who you are and that you&apos;re able to provide the service you
                register for.
              </li>
              <li>
                Your real-time location is shared with FOMEC, and with the car owner once you accept their job, so
                they know you&apos;re on your way (see section 3).
              </li>
              <li>
                FOMEC deducts its commission from each completed job&apos;s payment before the remainder is paid out
                to you, as described in section 4.
              </li>
              <li>
                You are responsible for the quality, safety, and legality of the work you perform, and for holding
                any licences or qualifications your trade requires under Ghanaian law. FOMEC connects you with car
                owners but does not supervise or guarantee your work.
              </li>
            </ul>
          </li>
        </ol>

        <p className="mt-10 text-sm text-muted-foreground">
          Questions about these terms? Contact us at{" "}
          <a href="mailto:support@fomec.app" className="text-primary hover:underline">
            support@fomec.app
          </a>
          .
        </p>
      </main>
    </div>
  )
}
