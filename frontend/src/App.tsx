import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { SalesProvider } from './context/SalesContext';
import { TechProvider } from './context/TechContext';
import { CustomerLayout } from './components/layout/CustomerLayout';
import { SalesLayout } from './components/layout/SalesLayout';
import { TechLayout } from './components/layout/TechLayout';

// Customer Portal Pages
import { HomePage } from './pages/customer/HomePage';
import { CourseCatalogPage } from './pages/customer/CourseCatalogPage';
import { CourseDetailPage } from './pages/customer/CourseDetailPage';
import { SignInPage } from './pages/customer/SignInPage';
import { SignUpPage } from './pages/customer/SignUpPage';
import { ForgotPasswordPage } from './pages/customer/ForgotPasswordPage';
import { CartPage } from './pages/customer/CartPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { PaymentPage } from './pages/customer/PaymentPage';
import { MyLearningPage } from './pages/customer/MyLearningPage';
import { LessonPlayerPage } from './pages/customer/LessonPlayerPage';
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage';
import { OrderDetailPage } from './pages/customer/OrderDetailPage';
import { NotificationsPage } from './pages/customer/NotificationsPage';
import { ProfileSettingsPage } from './pages/customer/ProfileSettingsPage';
import { SupportMessagesPage } from './pages/customer/SupportMessagesPage';

// Shared Staff Auth & Sales Portal Pages
import { StaffLoginPage } from './pages/staff/StaffLoginPage';
import { SalesDashboardPage } from './pages/sales/SalesDashboardPage';
import { SalesCourseListPage } from './pages/sales/SalesCourseListPage';
import { SalesCourseDetailPage } from './pages/sales/SalesCourseDetailPage';
import { SalesCourseFormPage } from './pages/sales/SalesCourseFormPage';
import { SalesOrderListPage } from './pages/sales/SalesOrderListPage';
import { SalesOrderDetailPage } from './pages/sales/SalesOrderDetailPage';
import { SalesChatPage } from './pages/sales/SalesChatPage';
import { SalesNotificationsPage } from './pages/sales/SalesNotificationsPage';
import { SalesProfilePage } from './pages/sales/SalesProfilePage';

// Technician Portal Pages
import { TechDashboardPage } from './pages/tech/TechDashboardPage';
import { TechPaymentGatewayPage } from './pages/tech/TechPaymentGatewayPage';
import { TechUsersPage } from './pages/tech/TechUsersPage';
import { TechChatPage } from './pages/tech/TechChatPage';
import { TechNotificationsPage } from './pages/tech/TechNotificationsPage';
import { TechProfilePage } from './pages/tech/TechProfilePage';

export function App() {
  return (
    <AppProvider>
      <SalesProvider>
        <TechProvider>
          <BrowserRouter>
            <Routes>
              {/* Standalone Customer Auth Pages */}
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Shared Internal Staff Login (Sales & Technician) */}
              <Route path="/staff/login" element={<StaffLoginPage />} />
              <Route path="/sales/login" element={<StaffLoginPage />} />
              <Route path="/tech/login" element={<StaffLoginPage />} />

              {/* Technician Portal Shell */}
              <Route path="/tech" element={<TechLayout />}>
                <Route index element={<Navigate to="/tech/dashboard" replace />} />
                <Route path="dashboard" element={<TechDashboardPage />} />
                <Route path="payment-gateway" element={<TechPaymentGatewayPage />} />
                <Route path="users" element={<TechUsersPage />} />
                <Route path="chat" element={<TechChatPage />} />
                <Route path="notifications" element={<TechNotificationsPage />} />
                <Route path="profile" element={<TechProfilePage />} />
              </Route>

              {/* Sales Portal Shell */}
              <Route path="/sales" element={<SalesLayout />}>
                <Route index element={<Navigate to="/sales/dashboard" replace />} />
                <Route path="dashboard" element={<SalesDashboardPage />} />
                <Route path="courses" element={<SalesCourseListPage />} />
                <Route path="courses/new" element={<SalesCourseFormPage mode="create" />} />
                <Route path="courses/:courseCode" element={<SalesCourseDetailPage />} />
                <Route path="courses/:courseCode/edit" element={<SalesCourseFormPage mode="edit" />} />
                <Route path="orders" element={<SalesOrderListPage />} />
                <Route path="orders/:orderCode" element={<SalesOrderDetailPage />} />
                <Route path="chat" element={<SalesChatPage />} />
                <Route path="notifications" element={<SalesNotificationsPage />} />
                <Route path="profile" element={<SalesProfilePage />} />
              </Route>

              {/* Standalone Dark-Header Lesson Player */}
              <Route path="/learn/:courseCode" element={<LessonPlayerPage />} />

              {/* Standard Customer Portal Shell */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CourseCatalogPage />} />
                <Route path="/courses/:courseCode" element={<CourseDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/payment/:orderCode" element={<PaymentPage />} />
                <Route path="/my-learning" element={<MyLearningPage />} />
                <Route path="/orders" element={<OrderHistoryPage />} />
                <Route path="/orders/:orderCode" element={<OrderDetailPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/messages" element={<SupportMessagesPage />} />
                <Route path="/profile" element={<ProfileSettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </TechProvider>
      </SalesProvider>
    </AppProvider>
  );
}

export default App;
