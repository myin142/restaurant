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

const readInteger = (item: Record<string, unknown>, attribute: string, minimum: number): number => {
  const value = item[attribute];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum) {
    const description = minimum > 0 ? 'a positive integer' : 'a non-negative integer';
    throw new ConfigurationError(`Configuration attribute "${attribute}" must be ${description}`);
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

const timeToMinutes = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map((part) => Number(part));
  return hours * 60 + minutes;
};

export const parseConfig = (item: Record<string, unknown>): RestaurantConfig => {
  const config: RestaurantConfig = {
    slotDurationMinutes: readInteger(item, 'slotDurationMinutes', 1),
    openingHours: {
      open: readTime(item, 'openTime'),
      close: readTime(item, 'closeTime'),
    },
    maxReservationsPerSlot: readInteger(item, 'maxReservationsPerSlot', 1),
    bookingWindowDays: readInteger(item, 'bookingWindowDays', 0),
    minPartySize: readInteger(item, 'minPartySize', 1),
    maxPartySize: readInteger(item, 'maxPartySize', 1),
  };

  if (config.minPartySize > config.maxPartySize) {
    throw new ConfigurationError(
      'Configuration attribute "minPartySize" must not exceed "maxPartySize"',
    );
  }

  if (timeToMinutes(config.openingHours.close) <= timeToMinutes(config.openingHours.open)) {
    throw new ConfigurationError('Configuration attribute "closeTime" must be after "openTime"');
  }

  return config;
};

export const validateConfigInput = (input: unknown): RestaurantConfig => {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new ConfigurationError('Request body must be a JSON object');
  }

  const record = input as Record<string, unknown>;
  const openingHours = record.openingHours;
  if (typeof openingHours !== 'object' || openingHours === null || Array.isArray(openingHours)) {
    throw new ConfigurationError(
      'Configuration attribute "openingHours" must be an object with "open" and "close" times',
    );
  }

  const hours = openingHours as Record<string, unknown>;
  return parseConfig({
    slotDurationMinutes: record.slotDurationMinutes,
    openTime: hours.open,
    closeTime: hours.close,
    maxReservationsPerSlot: record.maxReservationsPerSlot,
    bookingWindowDays: record.bookingWindowDays,
    minPartySize: record.minPartySize,
    maxPartySize: record.maxPartySize,
  });
};

export const configToItem = (config: RestaurantConfig): Record<string, unknown> => ({
  slotDurationMinutes: config.slotDurationMinutes,
  openTime: config.openingHours.open,
  closeTime: config.openingHours.close,
  maxReservationsPerSlot: config.maxReservationsPerSlot,
  bookingWindowDays: config.bookingWindowDays,
  minPartySize: config.minPartySize,
  maxPartySize: config.maxPartySize,
});
