import { Badge } from '@core/models/catalog';

/** Sustainability badge look, shared by the marketplace, product and artisan pages. */
export function badgeIcon(badge: Badge | null | undefined): string {
  switch (badge) {
    case 'MASTER_ARTISAN': return 'lucide:crown';
    case 'PLATINUM': return 'lucide:gem';
    case 'GOLD': return 'lucide:award';
    case 'SILVER': return 'lucide:medal';
    case 'BRONZE': return 'lucide:shield';
    default: return 'lucide:leaf';
  }
}

/** Translation key of a badge's name. */
export function badgeLabelKey(badge: Badge | null | undefined): string {
  switch (badge) {
    case 'MASTER_ARTISAN': return 'MARKETPLACE.BADGE_MASTER';
    case 'PLATINUM': return 'MARKETPLACE.BADGE_PLATINUM';
    case 'GOLD': return 'MARKETPLACE.BADGE_GOLD';
    case 'SILVER': return 'MARKETPLACE.BADGE_SILVER';
    case 'BRONZE': return 'MARKETPLACE.BADGE_BRONZE';
    default: return 'MARKETPLACE.BADGE_NONE';
  }
}

export function badgeClasses(badge: Badge | null | undefined): string {
  switch (badge) {
    case 'MASTER_ARTISAN': return 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white';
    case 'PLATINUM': return 'bg-gradient-to-r from-slate-500 to-slate-300 text-white';
    case 'GOLD': return 'bg-gradient-to-r from-yellow-500 to-amber-400 text-white';
    case 'SILVER': return 'bg-gradient-to-r from-gray-400 to-gray-300 text-white';
    case 'BRONZE': return 'bg-gradient-to-r from-orange-600 to-orange-400 text-white';
    default: return 'bg-emerald-100 text-emerald-700';
  }
}

export function hasBadge(badge: Badge | null | undefined): boolean {
  return !!badge && badge !== 'NONE';
}

export function scoreBarColor(score: number): string {
  if (score >= 75) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-orange-400';
}
