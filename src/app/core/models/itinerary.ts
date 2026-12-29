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
