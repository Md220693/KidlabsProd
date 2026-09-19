const {Buffer} = require('buffer');

const isDatabaseKey = value =>
  typeof value === 'string' && value.length > 0 &&
  !/[.#$\[\]/\u0000-\u001f\u007f]/.test(value) &&
  Buffer.byteLength(value, 'utf8') <= 768;

// Dependencies are injected so authorization and atomic writes can be tested offline.
exports.createDeleteEventHandler = (getDatabase, HttpsError) => async request => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in required.');
  const eventId = request.data?.eventId;
  if (!isDatabaseKey(eventId)) {
    throw new HttpsError('invalid-argument', 'A valid event ID is required.');
  }

  const database = getDatabase();
  const actor = (await database.ref(`Users/${uid}`).get()).val();
  const isSuperAdmin = actor?.role === 'super_admin';
  if (!isSuperAdmin && actor?.role !== 'organizer_admin') {
    throw new HttpsError('permission-denied', 'You do not have permission to delete events.');
  }

  const event = (await database.ref(`Events/${eventId}`).get()).val();
  if (!event) throw new HttpsError('not-found', 'Event not found.');
  if (!isSuperAdmin && (!actor.organizerId || actor.organizerId !== event.organizerId)) {
    throw new HttpsError('permission-denied', 'You cannot delete another organizer\'s event.');
  }
  if (event.organizerId && !isDatabaseKey(event.organizerId)) {
    throw new HttpsError('failed-precondition', 'The event has an invalid organizer reference.');
  }

  const updates = {
    [`Events/${eventId}`]: null,
    [`BookedEvents/${eventId}`]: null,
  };
  if (event.organizerId) {
    updates[`Organizers/${event.organizerId}/events/${eventId}`] = null;
  }
  // All three records are removed together, or none are removed.
  await database.ref().update(updates);
  return {success: true, message: 'Event deleted successfully'};
};
