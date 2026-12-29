import { SharedTrip } from '@core/models/itinerary';

export const whatsappUrl = (text: string, link: string): string => `https://wa.me/?text=${encodeURIComponent(`${text}\n${link}`)}`;

/** Facebook reads the title and the picture on the page itself. */
export const facebookUrl = (link: string): string => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;

export interface StoryBlock {
  heading: string;
  places: string;
}

/** The days that say something: a day with neither a city nor a place is left out. */
export function storyBlocks(trip: SharedTrip, dayLabel: (day: number) => string): StoryBlock[] {
  return trip.days
    .filter((d) => d.city || d.stops.length)
    .map((d) => ({
      heading: d.city ? `${dayLabel(d.number)} · ${d.city}` : dayLabel(d.number),
      places: d.stops.map((s) => s.title).join(' · '),
    }));
}

/** Lines no wider than `max`; past `limit` lines, the last one ends with "…". */
export function wrapText(text: string, max: number, limit: number, width: (line: string) => number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && width(longer) <= max) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length <= limit) return lines;
  const kept = lines.slice(0, limit);
  let last = kept[limit - 1];
  while (last && width(`${last}…`) > max) last = last.slice(0, -1);
  kept[limit - 1] = `${last.trimEnd()}…`;
  return kept;
}

const WIDTH = 1080;
const HEIGHT = 1920;
/** Instagram and Facebook cover the top and the bottom of a story with their own buttons. */
const TOP = 270;
const BOTTOM = 1540;
const FONT = "'SF Pro Display', Inter, 'Segoe UI', system-ui, sans-serif";

/** The picture for a WhatsApp status or a story: these take a picture, never a link alone. */
export async function storyPicture(title: string, blocks: StoryBlock[], intro: string, site: string, rtl: boolean): Promise<File | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  const background = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  background.addColorStop(0, '#B63739');
  background.addColorStop(1, '#6E1F22');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  let y = TOP;
  const write = (text: string, font: string, color: string, height: number, limit: number): void => {
    ctx.font = `${font} ${FONT}`;
    ctx.fillStyle = color;
    for (const line of wrapText(text, WIDTH - 180, limit, (l) => ctx.measureText(l).width)) {
      ctx.fillText(line, WIDTH / 2, y);
      y += height;
    }
  };
  write(intro, '500 36px', '#F6DDCB', 60, 2);
  y += 40;
  write(title, '800 84px', '#FFFFFF', 98, 3);
  // A short trip fills the picture too.
  const big = blocks.length <= 3;
  y += big ? 90 : 30;
  for (const [i, block] of blocks.entries()) {
    // Room for the heading, the lines of places and the site's name.
    if (y > BOTTOM - (big ? 330 : 230)) {
      write(`+ ${blocks.length - i}`, '700 44px', '#FFFFFF', 60, 1);
      break;
    }
    write(block.heading, big ? '700 56px' : '700 44px', '#FFFFFF', big ? 76 : 58, 1);
    write(block.places, big ? '400 44px' : '400 36px', '#F6DDCB', big ? 62 : 50, big ? 3 : 2);
    y += big ? 60 : 30;
  }
  y = BOTTOM;
  write(site, '700 44px', '#FFFFFF', 50, 1);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  return blob && new File([blob], 'marocsphere.png', { type: 'image/png' });
}
