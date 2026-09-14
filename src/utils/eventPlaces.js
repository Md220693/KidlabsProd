import {Booking} from '../models/Booking';

export const parseCapacity = value => {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const capacity = Number(value);
  return Number.isSafeInteger(capacity) && capacity >= 0 ? capacity : null;
};

export const getEventPlaces = (bookings, capacity) => {
  const booked = bookings.reduce((total, data) => {
    const status = String(data.status || 'confirmed').trim().toLowerCase();
    if (['cancelled', 'canceled', 'declined', 'rejected'].includes(status)) return total;
    return total + new Booking(data).getTotalParticipants();
  }, 0);
  const total = parseCapacity(capacity);
  return {
    booked,
    capacity: total,
    available: total === null ? null : Math.max(0, total - booked),
  };
};
