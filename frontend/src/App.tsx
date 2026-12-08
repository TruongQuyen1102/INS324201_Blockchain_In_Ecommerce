import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { SalesProvider } from './context/SalesContext';
import { CustomerLayout } from './components/layout/CustomerLayout';
import { SalesLayout } from './components/layout/SalesLayout';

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

function TechPortalPlaceholder() {
  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#DAE1ED] p-8 text-center shadow-sm space-y-4">
        <img src="/logo-transparent.png" alt="Course" className="h-8 mx-auto object-contain" />
        <span className="inline-block px-3 py-1 rounded-full bg-[#E3EEFF] text-[#0056D2] text-xs font-bold">
          Technician Portal
        </span>
        <h1 className="text-2xl font-bold text-[#002761]">Technician Workspace Ready for Integration</h1>
        <p className="text-sm text-[#48546E]">
          You signed in with a Technician account via the shared Staff Login page. Technician Portal
          screens will be mounted on <code className="font-mono text-[#0056D2]">/tech/*</code>.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/staff/login"
            className="px-4 py-2 rounded-lg border border-[#DAE1ED] text-xs font-bold text-[#002761] hover:border-[#0056D2]"
          >
            Back to Staff Login
          </Link>
          <Link
            to="/sales/dashboard"
            className="px-4 py-2 rounded-lg bg-[#0056D2] text-white text-xs font-bold hover:bg-[#0048B0]"
          >
            Open Sales Portal
          </Link>
        </div>
      </div>
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <SalesProvider>
        <BrowserRouter>
          <Routes>
            {/* Standalone Auth Pages (Split-screen layout) */}
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Shared Internal Staff Login (Sales & Technician) */}
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route path="/sales/login" element={<StaffLoginPage />} />
            <Route path="/tech/login" element={<StaffLoginPage />} />

            {/* Technician Portal Placeholder (ready for Tech Frontend merge) */}
            <Route path="/tech/*" element={<TechPortalPlaceholder />} />

            {/* Sales Portal Shell (Collapsible Sidebar + Top Bar + Avatar Dropdown) */}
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

            {/* Standard Customer Portal Shell (Navbar + Footer + Live Chat) */}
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
      </SalesProvider>
    </AppProvider>
  );
}

export default App;
