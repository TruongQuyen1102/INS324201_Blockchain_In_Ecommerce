import { env } from '../../config/env';
import { HttpAnalyticsRepository } from '../http/httpAnalyticsRepository';
import { HttpAuthRepository } from '../http/httpAuthRepository';
import { HttpConversationRepository } from '../http/httpConversationRepository';
import { HttpCourseRepository } from '../http/httpCourseRepository';
import { HttpNotificationRepository } from '../http/httpNotificationRepository';
import { HttpOrderRepository } from '../http/httpOrderRepository';
import { HttpProfileRepository } from '../http/httpProfileRepository';
import { MockAnalyticsRepository } from '../mock/mockAnalyticsRepository';
import { MockAuthRepository } from '../mock/mockAuthRepository';
import { MockConversationRepository } from '../mock/mockConversationRepository';
import { MockCourseRepository } from '../mock/mockCourseRepository';
import { MockNotificationRepository } from '../mock/mockNotificationRepository';
import { MockOrderRepository } from '../mock/mockOrderRepository';
import { MockProfileRepository } from '../mock/mockProfileRepository';
import type {
  AnalyticsRepository,
  AuthRepository,
  ConversationRepository,
  CourseRepository,
  NotificationRepository,
  OrderRepository,
  ProfileRepository,
} from './interfaces';

export const authRepository: AuthRepository =
  env.dataMode === 'api' ? new HttpAuthRepository() : new MockAuthRepository();

export const courseRepository: CourseRepository =
  env.dataMode === 'api' ? new HttpCourseRepository() : new MockCourseRepository();

export const orderRepository: OrderRepository =
  env.dataMode === 'api' ? new HttpOrderRepository() : new MockOrderRepository();

export const profileRepository: ProfileRepository =
  env.dataMode === 'api' ? new HttpProfileRepository() : new MockProfileRepository();

export const analyticsRepository: AnalyticsRepository =
  env.dataMode === 'api' ? new HttpAnalyticsRepository() : new MockAnalyticsRepository();

export const notificationRepository: NotificationRepository =
  env.dataMode === 'api' ? new HttpNotificationRepository() : new MockNotificationRepository();

export const conversationRepository: ConversationRepository =
  env.dataMode === 'api' ? new HttpConversationRepository() : new MockConversationRepository();
