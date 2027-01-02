import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { App as AntApp, Flex, Spin } from 'antd';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

import ProtectedRoute from './components/ProtectedRoute';
import CustomerSchedulePage from './pages/CustomerSchedulePage';

// Lazy-load các trang Admin, Login & Feedback để tối ưu tốc độ tải trang chủ khách hàng
const MainLayout = lazy(() => import('./layouts/MainLayout'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const CustomerFeedbackPage = lazy(() => import('./pages/CustomerFeedbackPage'));
const CustomerPolicyPage = lazy(() => import('./pages/CustomerPolicyPage'));
const CustomerMakeupPricePage = lazy(() => import('./pages/CustomerMakeupPricePage'));
const CustomerCourseDetailPage = lazy(() => import('./pages/CustomerCourseDetailPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CampaignPage = lazy(() => import('./pages/CampaignPage'));
const SessionPage = lazy(() => import('./pages/SessionPage'));
const StudentPage = lazy(() => import('./pages/StudentPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const MakeupPricingPage = lazy(() => import('./pages/MakeupPricingPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

// Cấu hình dayjs dùng locale tiếng Việt toàn cục
dayjs.locale('vi');

function PageFallback() {
  return (
    <Flex justify="center" align="center" style={{ minHeight: '60vh' }}>
      <Spin size="large" />
    </Flex>
  );
}

// ─── App Root ────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AntApp>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* ── 1. Public Routes ── */}
            <Route path="/" element={<CustomerSchedulePage />} />
            <Route path="/schedule" element={<CustomerSchedulePage />} />
            <Route path="/course/:id/detail" element={<CustomerCourseDetailPage />} />
            <Route path="/khoa-hoc/:id" element={<CustomerCourseDetailPage />} />
            <Route path="/makeup-pricing" element={<CustomerMakeupPricePage />} />
            <Route path="/gia-makeup" element={<CustomerMakeupPricePage />} />
            <Route path="/feedback" element={<CustomerFeedbackPage />} />
            <Route path="/feedbacks" element={<CustomerFeedbackPage />} />
            <Route path="/policy" element={<CustomerPolicyPage />} />
            <Route path="/chinh-sach" element={<CustomerPolicyPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* ── 2. Admin Routes (Prefix /admin): Bảo vệ bởi ProtectedRoute ── */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="campaigns" element={<CampaignPage />} />
              <Route path="sessions" element={<SessionPage />} />
              <Route path="students" element={<StudentPage />} />
              <Route path="feedbacks" element={<FeedbackPage />} />
              <Route path="makeup-pricing" element={<MakeupPricingPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* ── 3. Fallback: Trả về trang chủ khách hàng ── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AntApp>
  );
}
