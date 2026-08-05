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

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const readNumber = (item: Record<string, unknown>, attribute: string): number => {
  const value = item[attribute];
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new ConfigurationError(
      `Configuration attribute "${attribute}" must be a positive integer`,
    );
  }
  return value;
};

const readTime = (item: Record<string, unknown>, attribute: string): string => {
  const value = item[attribute];
  if (typeof value !== 'string' || !TIME_PATTERN.test(value)) {
    throw new ConfigurationError(
      `Configuration attribute "${attribute}" must be a 24h "HH:mm" time`,
    );
  }
  return value;
};

export const parseConfig = (item: Record<string, unknown>): RestaurantConfig => {
  const config: RestaurantConfig = {
    slotDurationMinutes: readNumber(item, 'slotDurationMinutes'),
    openingHours: {
      open: readTime(item, 'openTime'),
      close: readTime(item, 'closeTime'),
    },
    maxReservationsPerSlot: readNumber(item, 'maxReservationsPerSlot'),
    bookingWindowDays: readNumber(item, 'bookingWindowDays'),
    minPartySize: readNumber(item, 'minPartySize'),
    maxPartySize: readNumber(item, 'maxPartySize'),
  };

  if (config.minPartySize > config.maxPartySize) {
    throw new ConfigurationError(
      'Configuration attribute "minPartySize" must not exceed "maxPartySize"',
    );
  }

  return config;
};
