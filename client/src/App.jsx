import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import TutorDetailPage from './pages/TutorDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MessagesPage from './pages/MessagesPage';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentRequestsPage from './pages/student/StudentRequestsPage';
import StudentClassesPage from './pages/student/StudentClassesPage';
import ClassWorkspacePage from './pages/student/ClassWorkspacePage';

import TutorDashboard from './pages/tutor/TutorDashboard';
import TutorProfilePage from './pages/tutor/TutorProfilePage';
import TutorSchedulePage from './pages/tutor/TutorSchedulePage';
import TutorRequestsPage from './pages/tutor/TutorRequestsPage';
import TutorClassesPage from './pages/tutor/TutorClassesPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminVerificationPage from './pages/admin/AdminVerificationPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminClassesPage from './pages/admin/AdminClassesPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';

export default function App() {
  return (
    <div
      className="min-h-screen bg-cover bg-right-bottom bg-fixed bg-no-repeat"
      style={{ backgroundImage: "url('/hue-hero-bg.png')" }}
    >
      <div className="flex min-h-screen flex-col bg-white/70">
        <Navbar />
        <main className="flex-1">
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/tutors/:id" element={<TutorDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Shared Class Workspace (Student, Tutor, Admin) */}
          <Route
            path="/classes/:id"
            element={
              <ProtectedRoute allowedRoles={['STUDENT', 'TUTOR', 'ADMIN']}>
                <ClassWorkspacePage />
              </ProtectedRoute>
            }
          />

          {/* Shared Class Messages (Student & Tutor) */}
          <Route
            path="/messages"
            element={
              <ProtectedRoute allowedRoles={['STUDENT', 'TUTOR']}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/messages"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor/messages"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />

          {/* Student routes */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/requests"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/create-request"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/classes"
            element={
              <ProtectedRoute allowedRoles={['STUDENT']}>
                <StudentClassesPage />
              </ProtectedRoute>
            }
          />

          {/* Tutor routes */}
          <Route
            path="/tutor/dashboard"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <TutorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor/profile"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <TutorProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor/schedule"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <TutorSchedulePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor/requests"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <TutorRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor/classes"
            element={
              <ProtectedRoute allowedRoles={['TUTOR']}>
                <TutorClassesPage />
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/verifications"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminVerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/classes"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminClassesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminReviewsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </main>
        <Footer />
        <ChatWidget />
      </div>
    </div>
  );
}
