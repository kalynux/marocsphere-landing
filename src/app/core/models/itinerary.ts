export interface ItinerarySummary {
  id: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  dayCount: number;
  stopCount: number;
  cities: string[];
  generatedByAi: boolean;
  createdAt: string;
  updatedAt: string;
}
