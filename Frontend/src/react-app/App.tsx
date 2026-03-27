import { lazy, Suspense, type ReactNode } from "react";
import {
  Navigate,
  Outlet,
  RouterProvider,
  ScrollRestoration,
  createBrowserRouter,
} from "react-router-dom";
import AppLayout from "@/react-app/components/layout/AppLayout";
import SkeletonLoader from "@/react-app/components/shared/SkeletonLoader";

const Dashboard = lazy(() => import("@/react-app/pages/Dashboard"));
const FirePlanner = lazy(() => import("@/react-app/pages/FirePlanner"));
const HealthScore = lazy(() => import("@/react-app/pages/HealthScore"));
const TaxWizard = lazy(() => import("@/react-app/pages/TaxWizard"));
const MFXray = lazy(() => import("@/react-app/pages/MFXray"));
const LifeEvents = lazy(() => import("@/react-app/pages/LifeEvents"));
const CouplesPlanner = lazy(() => import("@/react-app/pages/CouplesPlanner"));
const Chat = lazy(() => import("@/react-app/pages/Chat"));
const Settings = lazy(() => import("@/react-app/pages/Settings"));
const Login = lazy(() => import("@/react-app/pages/Login"));
const NotFound = lazy(() => import("@/react-app/pages/NotFound"));

function ProtectedRoute() {
  const requiresAuth = true;
  const token = localStorage.getItem("auth_token");

  if (requiresAuth && !token) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

function SuspensePage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<SkeletonLoader variant="dashboard" />}>{children}</Suspense>;
}

function RootLayout() {
  return (
    <>
      <ScrollRestoration />
      <AppLayout />
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { path: "/", element: <SuspensePage><Dashboard /></SuspensePage> },
          { path: "/fire-planner", element: <SuspensePage><FirePlanner /></SuspensePage> },
          { path: "/health-score", element: <SuspensePage><HealthScore /></SuspensePage> },
          { path: "/tax-wizard", element: <SuspensePage><TaxWizard /></SuspensePage> },
          { path: "/mf-xray", element: <SuspensePage><MFXray /></SuspensePage> },
          { path: "/life-events", element: <SuspensePage><LifeEvents /></SuspensePage> },
          { path: "/couples", element: <SuspensePage><CouplesPlanner /></SuspensePage> },
          { path: "/chat", element: <SuspensePage><Chat /></SuspensePage> },
          { path: "/settings", element: <SuspensePage><Settings /></SuspensePage> },
        ],
      },
    ],
  },
  { path: "/login", element: <SuspensePage><Login /></SuspensePage> },
  { path: "*", element: <SuspensePage><NotFound /></SuspensePage> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
