const {createDeleteEventHandler} = require('../functions/deleteEvent');

class TestHttpsError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const setup = (actor, event = {organizerId: 'org-1'}) => {
  const update = jest.fn().mockResolvedValue(undefined);
  const ref = jest.fn(path => ({
    get: jest.fn().mockResolvedValue({val: () => path.startsWith('Users/') ? actor : event}),
    update,
  }));
  return {
    ref,
    update,
    run: createDeleteEventHandler(() => ({ref}), TestHttpsError),
  };
};
const request = {auth: {uid: 'user-1'}, data: {eventId: 'event-1'}};

test('organizer deletes their event, bookings and index in one atomic update', async () => {
  const {run, update, ref} = setup({role: 'organizer_admin', organizerId: 'org-1'});
  await expect(run(request)).resolves.toMatchObject({success: true});
  expect(ref).toHaveBeenCalledWith('Users/user-1');
  expect(ref).toHaveBeenCalledWith('Events/event-1');
  expect(update).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith({
    'Events/event-1': null,
    'BookedEvents/event-1': null,
    'Organizers/org-1/events/event-1': null,
  });
});

test.each([
  null,
  {role: 'team_member', organizerId: 'org-1'},
  {role: 'organizer_admin', organizerId: 'org-2'},
  {role: 'organizer_admin'},
  {isAdmin: true},
])('rejects unauthorized stored user %j despite forged client role', async actor => {
  const {run, update} = setup(actor);
  await expect(run({...request, data: {...request.data, role: 'super_admin', organizerId: 'org-1'}}))
    .rejects.toMatchObject({code: 'permission-denied'});
  expect(update).not.toHaveBeenCalled();
});

test('requires authentication before reading data', async () => {
  const {run, ref} = setup(null);
  await expect(run({data: request.data})).rejects.toMatchObject({code: 'unauthenticated'});
  expect(ref).not.toHaveBeenCalled();
});

test.each(['', '../Events', 'event/key', 'event.key', 'event#key', 'event[key]', 12, null])(
  'rejects invalid event key %p before reading data', async eventId => {
    const {run, ref} = setup({role: 'super_admin'});
    await expect(run({...request, data: {eventId}})).rejects.toMatchObject({code: 'invalid-argument'});
    expect(ref).not.toHaveBeenCalled();
  },
);

test('super admin can delete another organizer event', async () => {
  const {run} = setup({role: 'super_admin', organizerId: 'another-org'});
  await expect(run(request)).resolves.toMatchObject({success: true});
});

test('super admin can delete legacy events without an organizer reference', async () => {
  const {run, update} = setup({role: 'super_admin'}, {name: 'Legacy event'});
  await run(request);
  expect(update).toHaveBeenCalledWith({'Events/event-1': null, 'BookedEvents/event-1': null});
});

test('missing event does not delete bookings or other data', async () => {
  const {run, update} = setup({role: 'super_admin'}, null);
  await expect(run(request)).rejects.toMatchObject({code: 'not-found'});
  expect(update).not.toHaveBeenCalled();
});

test('invalid stored organizer reference cannot target another database path', async () => {
  const {run, update} = setup({role: 'super_admin'}, {organizerId: 'org/other'});
  await expect(run(request)).rejects.toMatchObject({code: 'failed-precondition'});
  expect(update).not.toHaveBeenCalled();
});

test('failed atomic write does not report success or fall back to partial deletes', async () => {
  const {run, update} = setup({role: 'organizer_admin', organizerId: 'org-1'});
  update.mockRejectedValue(new Error('Write failed'));
  await expect(run(request)).rejects.toThrow('Write failed');
  expect(update).toHaveBeenCalledTimes(1);
});
