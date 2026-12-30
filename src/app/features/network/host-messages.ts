import { SpaceDeparture } from '@core/models/network';

export type MessageLang = 'fr' | 'en';
export type MessageKind = 'INVITE' | 'GUARANTEED' | 'CANCELLED' | 'AFTER';

/** The messages that make sense today, for this departure. */
export function messageKinds(s: SpaceDeparture): MessageKind[] {
  const d = s.departure;
  if (d.status === 'CANCELLED') return ['CANCELLED'];
  if (d.past) return ['AFTER'];
  if (!d.joinable) return [];
  return d.status === 'CONFIRMED' ? ['INVITE', 'GUARANTEED'] : ['INVITE'];
}

/**
 * What a host sends by hand to a guest, in the guest's language and not in that of the page. MarocSphere sends nothing.
 * `link` carries the host's code. If the host is paid, the guest is told.
 */
export function hostMessage(kind: MessageKind, lang: MessageLang, s: SpaceDeparture, host: string, link: string): string {
  const d = s.departure;
  const fr = lang === 'fr';
  const day = new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d.startDate}T00:00:00Z`));
  const mad = (centimes: number): string => new Intl.NumberFormat(fr ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 2 }).format(centimes / 100);
  const left = d.maxPeople - d.peopleCount;
  if (kind === 'GUARANTEED') {
    return fr
      ? `Bonne nouvelle, le départ de ${day} à ${d.startTime} est garanti. Il reste ${left} place(s). Si vous voulez venir : ${link}`
      : `Good news, the departure on ${day} at ${d.startTime} is guaranteed. There are ${left} place(s) left. If you would like to join: ${link}`;
  }
  if (kind === 'CANCELLED') {
    return fr
      ? `Le départ de ${day} est annulé. Vous n’avez rien payé. Dites-moi si vous préférez que je vous conseille autre chose.`
      : `The departure on ${day} is cancelled. You have paid nothing. Tell me if you would like another suggestion.`;
  }
  if (kind === 'AFTER') {
    return fr
      ? `Comment s’est passée votre sortie ? Si quelque chose n’allait pas, dites-le-moi. Si vous avez acheté un objet avec un QR, il raconte qui l’a fait. Votre avis : ${link}`
      : `How was your outing? If anything went wrong, please tell me. If you bought an object with a QR code, it tells you who made it. Your review: ${link}`;
  }
  const own = s.shares.find((x) => x.role === 'PROPOSER' && x.amount > 0);
  const paid = !own ? '' : fr
    ? ` Je reçois ${mad(own.amount)} MAD ${own.per === 'PERSON' ? 'par personne ' : ''}si vous participez.`
    : ` I receive ${mad(own.amount)} MAD ${own.per === 'PERSON' ? 'per person ' : ''}if you join.`;
  const seller = d.seller ? (fr ? ` à l’agence ${d.seller.name}` : ` to the agency ${d.seller.name}`) : '';
  const state = d.status === 'CONFIRMED'
    ? fr ? 'Le départ est déjà garanti.' : 'It is already guaranteed.'
    : fr ? `Le départ est garanti à partir de ${d.minPeople} personnes.` : `It is guaranteed from ${d.minPeople} people.`;
  return fr
    ? `Bonjour, ici ${host}. Pendant votre séjour, un petit groupe part ${day} à ${d.startTime} : « ${d.title} », à ${d.city}. C’est ${mad(d.pricePerPerson)} MAD par personne, à payer sur place${seller}. ${state}${paid} Vous ne payez rien maintenant : ${link}`
    : `Hello, this is ${host}. During your stay, a small group goes out on ${day} at ${d.startTime}: “${d.title}”, in ${d.city}. It is ${mad(d.pricePerPerson)} MAD per person, paid on the spot${seller}. ${state}${paid} You pay nothing now: ${link}`;
}
