import { AssistantLink } from '@core/models/engagement';
import { linkTarget } from './assistant-links';

const link = (extra: Partial<AssistantLink>): AssistantLink => ({ kind: 'GUIDE', refId: 'g1', name: 'Hassan', city: null, group: null, ...extra });

describe('assistant links', () => {
  it('opens the page of an item, of a group and of the account', () => {
    expect(linkTarget(link({}))?.path).toEqual(['/guides', 'g1']);
    const group = { id: 'x', slug: 'hiking', name: { fr: 'Randonnée', en: 'Hiking', ar: 'المشي' } };
    expect(linkTarget(link({ kind: 'GROUP', refId: 'x', name: null, group }))?.path).toEqual(['/community/groups', 'hiking']);
    expect(linkTarget(link({ kind: 'PAGE', refId: 'BOOKINGS', name: null }))).toMatchObject({ path: ['/account/bookings'], label: 'BOOKINGS.TITLE' });
  });

  it('opens a departure, and those of the client', () => {
    expect(linkTarget(link({ kind: 'DEPARTURE', refId: 'd1' }))?.path).toEqual(['/departures', 'd1']);
    expect(linkTarget(link({ kind: 'PAGE', refId: 'MY_DEPARTURES', name: null }))).toMatchObject({ path: ['/departures'], query: { scope: 'MINE' } });
  });

  it('leaves out what this version of the site cannot open', () => {
    for (const unknown of [link({ kind: 'CASTLE' }), link({ kind: 'PAGE', refId: 'ADMIN' }), link({ kind: 'GROUP' }), link({ name: null })]) expect(linkTarget(unknown)).toBeNull();
  });
});
