import mockFixture from './salesMockData.json';
import { isSalesAuthorizedNotification } from '../communicationDtoMapper';
import { MOCK_SALES_USER_ID } from './mockStore';

export function getInitialUnreadNotificationCount(): number {
  return mockFixture.notifications.filter(
    (item) => isSalesAuthorizedNotification(item, MOCK_SALES_USER_ID) && !item.isRead,
  ).length;
}
