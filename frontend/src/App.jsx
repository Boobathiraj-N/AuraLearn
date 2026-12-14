
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  connectSocket,
  disconnectSocket,
} from "./services/socketService";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import LoginSuccess from "./pages/LoginSuccess";

import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/dashboard/ProtectedRoute";

import AdminDashboard from "./pages/admin/AdminDashboard";
import StaffManagement from "./pages/admin/StaffManagement";
import CourseManagement from "./pages/admin/CourseManagement";
import LessonManagement from "./pages/admin/LessonManagement";
import ModuleManagement from "./pages/admin/ModuleManagement";

import SetStaffPassword from "./pages/portal/SetStaffPassword";

import StaffDashboard from "./pages/staff/StaffDashboard";
import LeadManagement from "./pages/staff/LeadManagement";
import LeadDetails from "./pages/staff/LeadDetails";

import CourseListing from "./pages/student/CourseListing";
import MyCourses from "./pages/student/MyCourses";
import StudentLearning from "./pages/student/StudentLearning";
import CourseIntroduction from "./pages/student/CourseIntroduction";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ChangePassword from "./pages/ChangePassword";
import GroupChat from "./pages/student/GroupChat";
import SupportGroups from "./pages/staff/SupportGroups";
import SupportGroupChat from "./pages/staff/SupportGroupChat";
import GroupAccessManagement from "./pages/admin/GroupAccessManagement";
import MyPurchases from "./pages/student/MyPurchases";
import CourseKnowledgeAI from "./pages/staff/CourseKnowledgeAI";
import StudentLayout from "./layouts/StudentLayout";
import StudentGroups from "./pages/student/StudentGroups";

import "./App.css";

function GlobalSocket() {
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (token) {
      const socket = connectSocket(token);

      const handleNotification = (data) => {
        console.log("GLOBAL SOCKET NOTIFICATION RECEIVED:", data);
      };

      socket.on("new-notification", handleNotification);

      return () => {
        socket.off("new-notification", handleNotification);
      };
    } else {
      disconnectSocket();
    }
  }, [location.pathname]);

  return null;
}

function App() {
  return (
    <BrowserRouter>

      <GlobalSocket />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/portal/set-password" element={<SetStaffPassword />} />
        <Route path="/login-success" element={<LoginSuccess />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* All authenticated users */}

        <Route element={<ProtectedRoute />}>
          <Route
            path="/change-password"
            element={<ChangePassword />}
          />
        </Route>




        {/* Student Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
          <Route element={<StudentLayout />}>
            {/* Student Landing Page */}
            <Route path="/student" element={<CourseListing />} />

            {/* Old course listing URL */}
            <Route
              path="/student/courses"
              element={<Navigate to="/student" replace />}
            />

            {/* Course Introduction */}
            <Route
              path="/student/courses/:courseId"
              element={<CourseIntroduction />}
            />

            {/* Enrolled Courses */}
            <Route path="/student/my-courses" element={<MyCourses />} />

            {/* Student Learning */}
            <Route
              path="/student/courses/:courseId/learn"
              element={<StudentLearning />}
            />

            {/* Student Groups List */}
            <Route
              path="/student/groups"
              element={<StudentGroups />}
            />

            {/* Group Chat */}
            <Route
              path="/student/groups/:groupId"
              element={<GroupChat />}
            />

            {/* My Purchases */}
            <Route
              path="/student/my-purchases"
              element={<MyPurchases />}
            />
          </Route>
        </Route>

        {/* Unauthorized */}
        <Route
          path="/unauthorized"
          element={<h1>403 - Access Denied</h1>}
        />


        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="staff" element={<StaffManagement />} />
            <Route path="group-access" element={<GroupAccessManagement />} />
            <Route path="courses" element={<CourseManagement />} />
            <Route path="lessons" element={<LessonManagement />} />
            <Route path="modules" element={<ModuleManagement />} />
            <Route
              path="settings"
              element={<h1>Settings — Coming later</h1>}
            />
          </Route>
        </Route>

        {/* Support Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["support"]} />}>
          <Route path="/support" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/support/leads" replace />} />
            <Route path="leads" element={<LeadManagement />} />
            <Route path="leads/:leadId" element={<LeadDetails />} />
            <Route path="groups" element={<SupportGroups />} />
            <Route path="groups/:groupId" element={<SupportGroupChat />} />
            <Route
              path="course-ai"
              element={<CourseKnowledgeAI />}
            />
          </Route>
        </Route>

        {/* Sales Protected Routes */}
        <Route element={<ProtectedRoute allowedRoles={["sales"]} />}>
          <Route path="/sales" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/sales/leads" replace />} />
            <Route path="leads" element={<LeadManagement />} />
            <Route path="leads/:leadId" element={<LeadDetails />} />
            <Route
              path="course-ai"
              element={<CourseKnowledgeAI />}
            />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
