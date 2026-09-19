import EventService from '../src/services/EventService';
import {getFunctions, httpsCallable} from '@react-native-firebase/functions';
import {update, remove} from '@react-native-firebase/database';

jest.mock('@react-native-firebase/functions', () => ({
  getFunctions: jest.fn(() => 'functions-instance'),
  httpsCallable: jest.fn(),
}));
jest.mock('@react-native-firebase/database', () => ({update: jest.fn(), remove: jest.fn()}));
jest.mock('../src/services/firebase', () => ({}));
jest.mock('../src/services/OrganizationService', () => ({}));

const actor = {role: 'organizer_admin', organizerId: 'org-1'};
beforeEach(() => jest.clearAllMocks());

test('calls the deployed function with only the event ID and never deletes directly', async () => {
  const call = jest.fn().mockResolvedValue({data: {success: true}});
  httpsCallable.mockReturnValue(call);
  await expect(EventService.deleteEvent('event-1', actor, {organizerId: 'org-1'}))
    .resolves.toEqual({success: true});
  expect(getFunctions).toHaveBeenCalledWith(undefined, 'us-central1');
  expect(httpsCallable).toHaveBeenCalledWith('functions-instance', 'adminDeleteEvent');
  expect(call).toHaveBeenCalledWith({eventId: 'event-1'});
  expect(update).not.toHaveBeenCalled();
  expect(remove).not.toHaveBeenCalled();
});

test('backend failure returns failure without attempting a client delete fallback', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  httpsCallable.mockReturnValue(jest.fn().mockRejectedValue(new Error('Permission denied')));
  try {
    await expect(EventService.deleteEvent('event-1', actor)).resolves.toEqual({
      success: false, message: 'Permission denied',
    });
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

test('team member is blocked by the app guard too', async () => {
  await expect(EventService.deleteEvent('event-1', {role: 'team_member'}))
    .resolves.toMatchObject({success: false});
  expect(httpsCallable).not.toHaveBeenCalled();
});
