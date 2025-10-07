import React, { Suspense, lazy } from "react";
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { AuthProvider } from './context/AuthContext';
import LocationLoader from './Components/LocationLoader';

import './i18n/i18n';
import "./App.css";

// Lazy loading za sve komponente - poboljšava vreme učitavanja
const Homepage = lazy(() => import('./pages/Homepage'));
const CreateResource = lazy(() => import('./pages/CreateResource'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Login = lazy(() => import('./pages/Login'));
const LoginContent = lazy(() => import("./Components/LoginContent"));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const EditMap = lazy(() => import('./pages/EditMap'));
const CreateEventForm = lazy(() => import('./Components/CreateEventForm'));
const RouteGuard = lazy(() => import('./Components/RouteGuard'));
const EditOrganizerProfile = lazy(() => import('./pages/EditOrganizerProfile'));
const EditSupplierProfile = lazy(() => import('./pages/EditSupplierProfile'));
const OrganizatorDashboard = lazy(() => import('./pages/OrganizatorDashboard'));
const OrganizerDashboardContent = lazy(() => import('./Components/OrganizerDashboardContent'));
const EditEvent = lazy(() => import('./pages/EditEvent'));
const EmailVerification = lazy(() => import('./Components/EmailVerification'));
const DeactivateAccount = lazy(() => import('./pages/DeactivateAccount'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));
const ChangeEmail = lazy(() => import('./pages/ChangeEmail'));
const ConfirmEmailChange = lazy(() => import('./pages/ConfirmEmailChange'));
const RevertEmail = lazy(() => import('./pages/RevertEmail'));
const ValidationDemo = lazy(() => import("./Components/ValidationDemo.jsx"));

// Loading komponenta za Suspense
const LoadingSpinner = () => (
  <div style={{
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh'
  }}>
    <LocationLoader size="large" />
  </div>
);

// Layout komponenta koja sadrži Suspense
const AppLayout = () => (
  <div className="App">
    <Suspense fallback={<LoadingSpinner />}>
      <Outlet />
    </Suspense>
  </div>
);

// Data router konfiguracija
const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: (
          <RouteGuard requireAuth={false}>
            <Homepage />
          </RouteGuard>
        )
      },
      {
        path: "about",
        element: <About />
      },
      {
        path: "contact",
        element: <Contact />
      },
      {
        path: "login",
        element: (
          <RouteGuard requireAuth={false}>
            <Login />
          </RouteGuard>
        )
      },
      {
        path: "login-content",
        element: <LoginContent />
      },
      {
        path: "validation-demo",
        element: <ValidationDemo />
      },
      {
        path: "verify-email",
        element: (
          <RouteGuard requireAuth={false}>
            <EmailVerification />
          </RouteGuard>
        )
      },
      {
        path: "confirm-email-change",
        element: (
          <RouteGuard requireAuth={false}>
            <ConfirmEmailChange />
          </RouteGuard>
        )
      },
      {
        path: "forgot-password",
        element: (
          <RouteGuard requireAuth={false}>
            <ForgotPassword />
          </RouteGuard>
        )
      },
      {
        path: "reset-password",
        element: (
          <RouteGuard requireAuth={false}>
            <ResetPassword />
          </RouteGuard>
        )
      },
      {
        path: "deactivate-account",
        element: (
          <RouteGuard requireAuth={false}>
            <DeactivateAccount />
          </RouteGuard>
        )
      },
      {
        path: "change-password",
        element: (
          <RouteGuard requireAuth={true}>
            <ChangePassword />
          </RouteGuard>
        )
      },
      {
        path: "change-email",
        element: (
          <RouteGuard requireAuth={true}>
            <ChangeEmail />
          </RouteGuard>
        )
      },
      {
        path: "revert-email",
        element: (
          <RouteGuard requireAuth={false}>
            <RevertEmail />
          </RouteGuard>
        )
      },
      {
        path: "organizer-dashboard",
        element: (
          <RouteGuard requiredRole="ORGANIZATOR" redirectTo="/not-found">
            <OrganizatorDashboard />
          </RouteGuard>
        ),
        children: [
          {
            index: true,
            element: <OrganizerDashboardContent />
          },
          {
            path: "create-event-form",
            element: (
              <RouteGuard requiredRole="ORGANIZATOR" redirectTo="/not-found">
                <CreateEventForm />
              </RouteGuard>
            )
          },
          {
            path: "edit-event/:eventId",
            element: (
              <RouteGuard requiredRole="ORGANIZATOR" redirectTo="/not-found">
                <EditEvent />
              </RouteGuard>
            )
          },
          {
            path: "profile-organizer",
            element: (
              <RouteGuard requiredRole="ORGANIZATOR" redirectTo="/not-found">
                <EditOrganizerProfile />
              </RouteGuard>
            )
          }
        ]
      },
      {
        path: "create",
        children: [
          {
            path: "resource",
            element: (
              <RouteGuard requiredRole="DOBAVLJAC" redirectTo="/not-found">
                <CreateResource />
              </RouteGuard>
            )
          }
        ]
      },
      {
        path: "homepage",
        element: <Homepage />
      },
      {
        path: "editMap/:id",
        element: <EditMap />
      },
      {
        path: "profile/supplier",
        element: (
          <RouteGuard requiredRole="DOBAVLJAC" redirectTo="/not-found">
            <EditSupplierProfile />
          </RouteGuard>
        )
      },
      {
        path: "not-found",
        element: <NotFound />
      },
      {
        path: "*",
        element: <NotFound />
      }
    ]
  }
]);

function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;