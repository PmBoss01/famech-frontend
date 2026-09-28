import type { User } from "@/lib/types"

export function AccountAvatar({ account, size = 32 }: { account: User | null; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-bold text-accent-foreground"
      style={{ height: size, width: size, fontSize: size * 0.4 }}
    >
      {account?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={account.avatar} alt="" className="h-full w-full object-cover" />
      ) : (
        account?.username?.[0]?.toUpperCase()
      )}
    </span>
  )
}
