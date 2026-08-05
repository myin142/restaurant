import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ApiError, fetchConfig, updateConfig } from './api';
import type { RestaurantConfig } from './types';

interface ConfigForm {
  slotDurationMinutes: string;
  openTime: string;
  closeTime: string;
  maxReservationsPerSlot: string;
  bookingWindowDays: string;
  minPartySize: string;
  maxPartySize: string;
}

type FieldName = keyof ConfigForm;
type FieldErrors = Partial<Record<FieldName, string>>;

interface Notice {
  kind: 'success' | 'error';
  text: string;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const INTEGER_PATTERN = /^-?\d+$/;

const NUMBER_FIELDS: Array<{ name: FieldName; label: string; min: number }> = [
  { name: 'slotDurationMinutes', label: 'Slot duration (minutes)', min: 1 },
  { name: 'maxReservationsPerSlot', label: 'Max reservations per slot', min: 1 },
  { name: 'bookingWindowDays', label: 'Booking window (days)', min: 0 },
  { name: 'minPartySize', label: 'Minimum party size', min: 1 },
  { name: 'maxPartySize', label: 'Maximum party size', min: 1 },
];

const configToForm = (config: RestaurantConfig): ConfigForm => ({
  slotDurationMinutes: String(config.slotDurationMinutes),
  openTime: config.openingHours.open,
  closeTime: config.openingHours.close,
  maxReservationsPerSlot: String(config.maxReservationsPerSlot),
  bookingWindowDays: String(config.bookingWindowDays),
  minPartySize: String(config.minPartySize),
  maxPartySize: String(config.maxPartySize),
});

const formToConfig = (form: ConfigForm): RestaurantConfig => ({
  slotDurationMinutes: Number(form.slotDurationMinutes.trim()),
  openingHours: { open: form.openTime, close: form.closeTime },
  maxReservationsPerSlot: Number(form.maxReservationsPerSlot.trim()),
  bookingWindowDays: Number(form.bookingWindowDays.trim()),
  minPartySize: Number(form.minPartySize.trim()),
  maxPartySize: Number(form.maxPartySize.trim()),
});

const parseInteger = (value: string): number | undefined => {
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    return undefined;
  }
  return Number(trimmed);
};

const timeToMinutes = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map((part) => Number(part));
  return hours * 60 + minutes;
};

const validateForm = (form: ConfigForm): FieldErrors => {
  const errors: FieldErrors = {};

  const checkInteger = (name: FieldName, label: string, min: number): number | undefined => {
    const value = parseInteger(form[name]);
    if (value === undefined) {
      errors[name] = `${label} must be an integer`;
    } else if (value < min) {
      errors[name] = `${label} must be at least ${min}`;
    }
    return value;
  };

  const checkTime = (name: 'openTime' | 'closeTime', label: string): void => {
    if (!TIME_PATTERN.test(form[name])) {
      errors[name] = `${label} must be a 24-hour HH:mm time`;
    }
  };

  checkInteger('slotDurationMinutes', 'Slot duration', 1);
  checkInteger('maxReservationsPerSlot', 'Max reservations per slot', 1);
  checkInteger('bookingWindowDays', 'Booking window', 0);
  const minPartySize = checkInteger('minPartySize', 'Minimum party size', 1);
  const maxPartySize = checkInteger('maxPartySize', 'Maximum party size', 1);

  checkTime('openTime', 'Opening time');
  checkTime('closeTime', 'Closing time');

  if (minPartySize !== undefined && maxPartySize !== undefined && minPartySize > maxPartySize) {
    errors.minPartySize = 'Minimum party size must not exceed maximum party size';
  }

  if (
    TIME_PATTERN.test(form.openTime) &&
    TIME_PATTERN.test(form.closeTime) &&
    timeToMinutes(form.closeTime) <= timeToMinutes(form.openTime)
  ) {
    errors.closeTime = 'Closing time must be after opening time';
  }

  return errors;
};

const SettingsPage = () => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState<ConfigForm | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    setStatus('loading');
    setLoadError('');
    try {
      const config = await fetchConfig();
      setForm(configToForm(config));
      setFieldErrors({});
      setNotice(null);
      setStatus('ready');
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'Failed to load configuration.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const updateField = (name: FieldName) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setForm((current) => (current ? { ...current, [name]: value } : current));
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }
      const next = { ...current };
      delete next[name];
      return next;
    });
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || saving) {
      return;
    }
    setNotice(null);
    const errors = validateForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    setSaving(true);
    try {
      const saved = await updateConfig(formToConfig(form));
      setForm(configToForm(saved));
      setNotice({ kind: 'success', text: 'Settings saved.' });
    } catch (error) {
      const text =
        error instanceof ApiError ? error.message : 'Failed to save settings. Please try again.';
      setNotice({ kind: 'error', text });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="settings-page">
      <h1>Restaurant settings</h1>

      {status === 'loading' && <p role="status">Loading configuration…</p>}

      {status === 'error' && (
        <div className="notice notice-error" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => void loadConfig()}>
            Retry
          </button>
        </div>
      )}

      {status === 'ready' && form && (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate>
          <div className="field">
            <label htmlFor="openTime">Opening time</label>
            <input
              id="openTime"
              name="openTime"
              type="time"
              value={form.openTime}
              onChange={updateField('openTime')}
              aria-invalid={fieldErrors.openTime ? true : undefined}
              required
            />
            {fieldErrors.openTime && (
              <p className="field-error" role="alert">
                {fieldErrors.openTime}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="closeTime">Closing time</label>
            <input
              id="closeTime"
              name="closeTime"
              type="time"
              value={form.closeTime}
              onChange={updateField('closeTime')}
              aria-invalid={fieldErrors.closeTime ? true : undefined}
              required
            />
            {fieldErrors.closeTime && (
              <p className="field-error" role="alert">
                {fieldErrors.closeTime}
              </p>
            )}
          </div>

          {NUMBER_FIELDS.map(({ name, label, min }) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <input
                id={name}
                name={name}
                type="number"
                min={min}
                step={1}
                value={form[name]}
                onChange={updateField(name)}
                aria-invalid={fieldErrors[name] ? true : undefined}
                required
              />
              {fieldErrors[name] && (
                <p className="field-error" role="alert">
                  {fieldErrors[name]}
                </p>
              )}
            </div>
          ))}

          {notice && (
            <p
              className={`notice ${notice.kind === 'success' ? 'notice-success' : 'notice-error'}`}
              role={notice.kind === 'success' ? 'status' : 'alert'}
            >
              {notice.text}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
};

export default SettingsPage;
