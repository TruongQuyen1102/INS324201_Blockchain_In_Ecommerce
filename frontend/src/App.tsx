import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { CustomerLayout } from './components/layout/CustomerLayout';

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

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Standalone Auth Pages (Split-screen layout) */}
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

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
            <Route path="/profile" element={<ProfileSettingsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
