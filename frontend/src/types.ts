export interface OpeningHours {
  open: string;
  close: string;
}

export interface RestaurantConfig {
  slotDurationMinutes: number;
  openingHours: OpeningHours;
  maxReservationsPerSlot: number;
  bookingWindowDays: number;
  minPartySize: number;
  maxPartySize: number;
}
