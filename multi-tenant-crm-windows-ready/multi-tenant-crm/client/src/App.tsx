import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, AuthUser, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const Insights = lazy(() => import('./pages/Insights').then((m) => ({ default: m.Insights })));
const Pipeline = lazy(() => import('./pages/Pipeline').then((m) => ({ default: m.Pipeline })));
const Leads = lazy(() => import('./pages/Leads').then((m) => ({ default: m.Leads })));
const Companies = lazy(() => import('./pages/Companies').then((m) => ({ default: m.Companies })));
const Contacts = lazy(() => import('./pages/Contacts').then((m) => ({ default: m.Contacts })));
const Tasks = lazy(() => import('./pages/Tasks').then((m) => ({ default: m.Tasks })));
const Activities = lazy(() => import('./pages/Activities').then((m) => ({ default: m.Activities })));
const Team = lazy(() => import('./pages/Team').then((m) => ({ default: m.Team })));
const Billing = lazy(() => import('./pages/Billing').then((m) => ({ default: m.Billing })));
const AuditSecurity = lazy(() => import('./pages/AuditSecurity').then((m) => ({ default: m.AuditSecurity })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));

function PageLoader() {
  return (
    <div className="space-y-4 animate-pulse py-4">
      <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800" />)}
      </div>
      <div className="h-64 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading workspace...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRoute({ allowedRoles, children }: { allowedRoles: AuthUser['role'][]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="insights" element={<Insights />} />
                    <Route path="pipeline" element={<Pipeline />} />
                    <Route path="leads" element={<Leads />} />
                    <Route path="companies" element={<Companies />} />
                    <Route path="contacts" element={<Contacts />} />
                    <Route path="tasks" element={<Tasks />} />
                    <Route path="activities" element={<Activities />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="team" element={<RoleRoute allowedRoles={['SUPER_ADMIN']}><Team /></RoleRoute>} />
                    <Route path="billing" element={<RoleRoute allowedRoles={['SUPER_ADMIN']}><Billing /></RoleRoute>} />
                    <Route path="audit" element={<RoleRoute allowedRoles={['SUPER_ADMIN']}><AuditSecurity /></RoleRoute>} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
