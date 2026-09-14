import {Booking} from '../src/models/Booking';

describe('booking participant counts', () => {
  test.each([1, 2, 3])('reads %i tickets from the live Firebase record format', tickets => {
    const booking = new Booking({tickets, kidtickets: 0});

    expect(booking.numberOfAdults).toBe(tickets);
    expect(booking.numberOfKids).toBe(0);
    expect(booking.getTotalParticipants()).toBe(tickets);
  });

  test('includes adult and child tickets in the displayed total', () => {
    const booking = new Booking({tickets: 1, kidtickets: 2});

    expect(booking.numberOfAdults).toBe(1);
    expect(booking.numberOfKids).toBe(2);
    expect(booking.getTotalParticipants()).toBe(3);
  });

  test.each([
    {tickets: '1', kidtickets: '2'},
    {numberOfAdults: '1', numberOfKids: '2'},
  ])('adds numeric strings instead of concatenating them: %j', data => {
    const booking = new Booking(data);

    expect(booking.getTotalParticipants()).toBe(3);
    expect(booking.toFirebaseObject()).toMatchObject({
      numberOfAdults: 1,
      numberOfKids: 2,
    });
  });

  test('preserves current fields, including explicit zero counts', () => {
    const booking = new Booking({
      numberOfAdults: 0,
      numberOfKids: 2,
      tickets: 5,
      kidtickets: 6,
    });

    expect(booking.numberOfAdults).toBe(0);
    expect(booking.numberOfKids).toBe(2);
    expect(booking.getTotalParticipants()).toBe(2);
  });

  test('resolves each count independently when field formats are mixed', () => {
    const booking = new Booking({numberOfAdults: 1, kidtickets: 2});

    expect(booking.getTotalParticipants()).toBe(3);
  });

  test.each([undefined, null, '', 'invalid', -1, 1.5, true, {}, Infinity])(
    'handles an invalid count (%p) without producing an invalid total',
    value => {
      const missing = new Booking({numberOfAdults: value, numberOfKids: value});
      expect(missing.getTotalParticipants()).toBe(0);

      const legacy = new Booking({
        numberOfAdults: value,
        numberOfKids: value,
        tickets: 1,
        kidtickets: 2,
      });
      expect(legacy.getTotalParticipants()).toBe(3);
    },
  );

  test('preserves counts when a booking is serialized and loaded again', () => {
    const original = new Booking({tickets: '2', kidtickets: '3'});
    const reloaded = new Booking(original.toFirebaseObject());

    expect(reloaded.numberOfAdults).toBe(2);
    expect(reloaded.numberOfKids).toBe(3);
    expect(reloaded.getTotalParticipants()).toBe(5);
  });
});
