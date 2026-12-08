import type {
  AuthSession,
  ChangePasswordInput,
  LoginCredentials,
  SalesUser,
} from '../../domain/auth.types';
import type {
  CourseCategory,
  CourseDifficulty,
  CourseFormPayload,
  CourseRecord,
  CourseVisibilityStatus,
} from '../../domain/course.types';
import type { OrderRecord, OrderStatus, PaymentChannel } from '../../domain/order.types';
import type {
  ChatMessageRecord,
  ConversationFilterParams,
  ConversationRecord,
  NotificationFilter,
  NotificationRecord,
  TechnicianSummary,
} from '../../domain/communication.types';
import type {
  CourseRevenueSummary,
  DashboardSummary,
  RevenuePeriod,
  RevenuePoint,
} from '../../domain/analytics.types';

export interface AuthRepository {
  login(credentials: LoginCredentials): Promise<AuthSession>;
  logout(): Promise<void>;
  getCurrentSession(): Promise<AuthSession | null>;
}

export interface CourseFilterParams {
  search?: string;
  categoryId?: number;
  difficultyLevel?: CourseDifficulty;
  visibilityStatus?: CourseVisibilityStatus;
}

export interface CourseRepository {
  listCategories(): Promise<CourseCategory[]>;
  listCourses(params?: CourseFilterParams): Promise<CourseRecord[]>;
  getCourseById(courseId: number): Promise<CourseRecord>;
  createCourse(payload: CourseFormPayload): Promise<CourseRecord>;
  updateCourse(courseId: number, payload: CourseFormPayload): Promise<CourseRecord>;
  updateVisibility(
    courseId: number,
    visibilityStatus: CourseVisibilityStatus,
  ): Promise<CourseRecord>;
  setActiveStatus(courseId: number, isActive: boolean): Promise<CourseRecord>;
}

export interface OrderFilterParams {
  search?: string;
  status?: OrderStatus;
  channel?: PaymentChannel;
}

export interface OrderRepository {
  listOrders(params?: OrderFilterParams): Promise<OrderRecord[]>;
  getOrderById(orderId: number): Promise<OrderRecord>;
  regenerateOrder(orderId: number): Promise<OrderRecord>;
}

export interface AnalyticsRepository {
  getDashboardSummary(): Promise<DashboardSummary>;
  getRevenueSeries(period: RevenuePeriod, courseId?: number): Promise<RevenuePoint[]>;
  getRevenueByCourse(): Promise<CourseRevenueSummary[]>;
}

export interface NotificationRepository {
  listNotifications(filter?: NotificationFilter): Promise<NotificationRecord[]>;
  getNotificationById(notificationId: number): Promise<NotificationRecord>;
  setReadStatus(notificationId: number, isRead: boolean): Promise<NotificationRecord>;
}

export interface ConversationRepository {
  listConversations(params?: ConversationFilterParams): Promise<ConversationRecord[]>;
  getConversationById(conversationId: number): Promise<ConversationRecord>;
  listMessages(conversationId: number): Promise<ChatMessageRecord[]>;
  sendMessage(conversationId: number, content: string): Promise<ChatMessageRecord>;
  listTechnicians(): Promise<TechnicianSummary[]>;
  addTechnician(conversationId: number, technicianId: number): Promise<ConversationRecord>;
  forwardMessage(
    conversationId: number,
    messageId: number,
    technicianId: number,
    note?: string,
  ): Promise<{ conversation: ConversationRecord; forwardedMessage: ChatMessageRecord }>;
  openOrderCoordinationThread(orderId: number): Promise<ConversationRecord>;
}

export interface ProfileRepository {
  getProfile(): Promise<SalesUser>;
  updateFullName(fullName: string): Promise<SalesUser>;
  updateAvatar(avatarUrl: string | null): Promise<SalesUser>;
  changePassword(input: ChangePasswordInput): Promise<void>;
}
