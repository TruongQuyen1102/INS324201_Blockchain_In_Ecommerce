import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '../components';
import { LoginPage } from '../features/auth/LoginPage';
import { AppShell } from '../layouts/AppShell';
import { ProtectedRoute } from './ProtectedRoute';

const SalesDashboardPage = lazy(() =>
  import('../features/dashboard/SalesDashboardPage').then((m) => ({
    default: m.SalesDashboardPage,
  })),
);
const CourseListPage = lazy(() =>
  import('../features/courses/CourseListPage').then((m) => ({
    default: m.CourseListPage,
  })),
);
const CreateCoursePage = lazy(() =>
  import('../features/courses/CreateCoursePage').then((m) => ({
    default: m.CreateCoursePage,
  })),
);
const CourseDetailsPage = lazy(() =>
  import('../features/courses/CourseDetailsPage').then((m) => ({
    default: m.CourseDetailsPage,
  })),
);
const EditCoursePage = lazy(() =>
  import('../features/courses/EditCoursePage').then((m) => ({
    default: m.EditCoursePage,
  })),
);
const OrderListPage = lazy(() =>
  import('../features/orders/OrderListPage').then((m) => ({
    default: m.OrderListPage,
  })),
);
const OrderDetailsPage = lazy(() =>
  import('../features/orders/OrderDetailsPage').then((m) => ({
    default: m.OrderDetailsPage,
  })),
);
const NotificationsPage = lazy(() =>
  import('../features/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  })),
);
const ChatMessagingPage = lazy(() =>
  import('../features/messages/ChatMessagingPage').then((m) => ({
    default: m.ChatMessagingPage,
  })),
);
const ProfilePage = lazy(() =>
  import('../features/profile/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  })),
);

function RouteSuspenseFallback() {
  return <LoadingState label="Loading Sales Portal view..." />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteSuspenseFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<SalesDashboardPage />} />
            <Route path="/courses" element={<CourseListPage />} />
            <Route path="/courses/new" element={<CreateCoursePage />} />
            <Route path="/courses/:courseId" element={<CourseDetailsPage />} />
            <Route path="/courses/:courseId/edit" element={<EditCoursePage />} />
            <Route path="/orders" element={<OrderListPage />} />
            <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/messages" element={<ChatMessagingPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
