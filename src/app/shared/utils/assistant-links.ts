import { AssistantLink } from '@core/models/engagement';

export interface LinkTarget {
  path: string[];
  query?: Record<string, string>;
  icon: string;
  /** Of one of the client's own pages: the words of its entry in the menu. */
  label: string | null;
}

const ITEMS: Record<string, { path: string; icon: string }> = {
  LANDMARK: { path: '/landmarks', icon: 'lucide:landmark' },
  EXPERIENCE: { path: '/experiences', icon: 'lucide:compass' },
  ARTISAN: { path: '/artisans', icon: 'lucide:user' },
  GUIDE: { path: '/guides', icon: 'lucide:user' },
  COOPERATIVE: { path: '/cooperatives', icon: 'lucide:handshake' },
  DEPARTURE: { path: '/departures', icon: 'lucide:calendar-check' },
  TRAVEL_GROUP: { path: '/community/travel', icon: 'lucide:tent' },
  PASSPORT: { path: '/passport', icon: 'lucide:award' },
};
const PAGES: Record<string, { path: string; query?: Record<string, string>; icon: string; label: string }> = {
  BOOKINGS: { path: '/account/bookings', icon: 'lucide:calendar-check', label: 'BOOKINGS.TITLE' },
  ORDERS: { path: '/account/orders', icon: 'lucide:package', label: 'ORDERS.TITLE' },
  CART: { path: '/cart', icon: 'lucide:shopping-bag', label: 'CART.TITLE' },
  FAVORITES: { path: '/account/favourites', icon: 'lucide:heart', label: 'CLIENT_HEADER.MY_FAVOURITES' },
  MESSAGES: { path: '/account/messages', icon: 'lucide:message-circle', label: 'CLIENT_HEADER.CHAT' },
  SUPPORT: { path: '/account/support', icon: 'lucide:headphones', label: 'CLIENT_HEADER.SUPPORT' },
  ITINERARIES: { path: '/account/itineraries', icon: 'lucide:map', label: 'CLIENT.MY_ITINERARIES' },
  COMMUNITY: { path: '/community', icon: 'lucide:users', label: 'COMMUNITY.MENU' },
  POSTS: { path: '/account/posts', icon: 'lucide:camera', label: 'COMMUNITY.MY_POSTS' },
  DEPARTURES: { path: '/departures', icon: 'lucide:calendar-check', label: 'DEPARTURES.TITLE' },
  MY_DEPARTURES: { path: '/departures', query: { scope: 'MINE' }, icon: 'lucide:calendar-check', label: 'DEPARTURES.MINE' },
  TRAVEL_GROUPS: { path: '/community/travel', icon: 'lucide:tent', label: 'TRAVEL.TITLE' },
  COOPERATIVES: { path: '/cooperatives', icon: 'lucide:handshake', label: 'COOPERATIVES.TITLE' },
  PARTNERS: { path: '/work-with-us', icon: 'lucide:briefcase', label: 'JOIN.TITLE' },
  PROFILE: { path: '/account/profile', icon: 'lucide:user', label: 'CLIENT_HEADER.PROFILE' },
};

/** Where a button below a reply leads; `null` for a kind or a page this version of the site does not have. */
export function linkTarget(link: AssistantLink): LinkTarget | null {
  if (link.kind === 'PAGE') {
    const page = PAGES[link.refId];
    return page ? { path: [page.path], query: page.query, icon: page.icon, label: page.label } : null;
  }
  if (link.kind === 'GROUP') {
    return link.group ? { path: ['/community/groups', link.group.slug], icon: 'lucide:users', label: null } : null;
  }
  const item = ITEMS[link.kind];
  return item && link.name ? { path: [item.path, link.refId], icon: item.icon, label: null } : null;
}
