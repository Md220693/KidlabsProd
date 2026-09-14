import {getEventPlaces, parseCapacity} from '../src/utils/eventPlaces';
import {Event} from '../src/models/Event';

describe('event booked places', () => {
  test('counts people across bookings, not booking records', () => {
    expect(getEventPlaces([
      {tickets: '2', kidtickets: '3'},
      {numberOfAdults: 1, numberOfKids: 2, status: 'confirmed'},
      {tickets: 2, status: 'pending'},
    ], '30')).toEqual({booked: 10, capacity: 30, available: 20});
  });

  test('excludes cancelled and declined bookings regardless of case', () => {
    const bookings = ['cancelled', ' CANCELED ', 'declined', 'rejected'].map(status => ({
      status, tickets: 4, kidtickets: 1,
    }));
    expect(getEventPlaces(bookings, 10).booked).toBe(0);
  });

  test('recalculates after a booking is cancelled', () => {
    const booking = {tickets: 4, kidtickets: 1, status: 'confirmed'};
    expect(getEventPlaces([booking], 10).available).toBe(5);
    expect(getEventPlaces([{...booking, status: 'cancelled'}], 10).available).toBe(10);
  });

  test('an empty event has all its places available', () => {
    expect(getEventPlaces([], 20)).toEqual({booked: 0, capacity: 20, available: 20});
  });

  test('missing capacity is unknown, not zero or unlimited', () => {
    expect(getEventPlaces([{tickets: 3}], undefined)).toEqual({
      booked: 3, capacity: null, available: null,
    });
  });

  test('availability never becomes negative when over capacity', () => {
    expect(getEventPlaces([{tickets: 12}], 10)).toEqual({
      booked: 12, capacity: 10, available: 0,
    });
  });

  test('preserves explicit zero capacity', () => {
    expect(getEventPlaces([], 0)).toEqual({booked: 0, capacity: 0, available: 0});
  });

  test('retains the previous booking count field compatibility', () => {
    expect(getEventPlaces([
      {numberOfAdults: 0, tickets: 20, numberOfKids: '2'},
      {tickets: 'invalid', kidtickets: -2},
    ], 10).booked).toBe(2);
  });
});

describe('optional event capacity', () => {
  test.each([undefined, null, '', ' ', 'invalid', -1, 2.5, true, Infinity])(
    'does not use invalid or absent capacity %p', value => {
      expect(parseCapacity(value)).toBeNull();
    },
  );

  test('legacy events can still be saved without setting capacity', () => {
    const event = new Event();
    expect(event.validate().errors.capacity).toBeUndefined();
    expect(event.toFirebaseObject().capacity).toBeNull();
  });

  test.each(['30', 0])('preserves capacity %p through editing and Firebase serialization', capacity => {
    const loaded = Event.fromFirebase('event-id', {capacity});
    const edited = new Event(loaded);
    const saved = edited.toFirebaseObject();
    expect(saved.capacity).toBe(Number(capacity));
    expect(Event.fromFirebase('event-id', saved).capacity).toBe(Number(capacity));
    expect(edited.validate().errors.capacity).toBeUndefined();
  });

  test('clearing capacity removes an existing limit', () => {
    const event = new Event({capacity: 20});
    event.capacity = '';
    expect(event.toFirebaseObject().capacity).toBeNull();
  });

  test.each(['abc', '-1', '1.5'])('rejects invalid capacity input %p', capacity => {
    expect(new Event({capacity}).validate().errors.capacity).toBeDefined();
  });
});
