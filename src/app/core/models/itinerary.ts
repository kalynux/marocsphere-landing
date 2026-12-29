export interface ItinerarySummary {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  dayCount: number;
  stopCount: number;
  cities: string[];
  generatedByAi: boolean;
  /** The public link's secret; null while the trip is private, absent from an API without sharing. */
  shareToken?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type StopKind = 'LANDMARK' | 'EXPERIENCE' | 'ARTISAN' | 'GUIDE' | 'NOTE';

export interface ItineraryStop {
  kind: StopKind;
  /** `null` for a NOTE. */
  refId: string | null;
  title: string;
  /** `HH:mm`. */
  time: string | null;
  note: string | null;
  /** `false` when its target is gone: greyed, without a link. */
  available: boolean;
  /** Of an available landmark only. */
  latitude: number | null;
  longitude: number | null;
}

export interface Itinerary {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  generatedByAi: boolean;
  days: { number: number; date: string | null; city: string | null; note: string | null; stops: ItineraryStop[] }[];
  shareToken?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The whole trip as the API saves it. */
export interface ItineraryBody {
  title: string;
  startDate: string | null;
  notes: string | null;
  days: {
    city: string | null;
    note: string | null;
    stops: { kind: StopKind; refId: string | null; title: string | null; time: string | null; note: string | null }[];
  }[];
}

/** What anyone with the link sees: no name, no date, no note. */
export interface SharedTrip {
  title: string;
  days: {
    number: number;
    city: string | null;
    stops: {
      kind: 'LANDMARK' | 'EXPERIENCE' | 'ARTISAN' | 'GUIDE';
      refId: string;
      title: string;
      latitude: number | null;
      longitude: number | null;
    }[];
  }[];
}
