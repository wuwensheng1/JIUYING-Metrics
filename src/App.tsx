import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MainLayout } from '@/components/layout/MainLayout';
import { Login } from '@/pages/Login';
import { ProtectedRoute } from '@/components/RouteGuard';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const Dashboard = lazy(() => import('@/pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Ask = lazy(() => import('@/pages/Ask').then(m => ({ default: m.Ask })));
const Messages = lazy(() => import('@/pages/Messages').then(m => ({ default: m.Messages })));
const Analysis = lazy(() => import('@/pages/Analysis').then(m => ({ default: m.Analysis })));
const ApprovalPage = lazy(() => import('@/pages/Approval').then(m => ({ default: m.ApprovalPage })));
const AtomicMetricPage = lazy(() => import('@/pages/AtomicMetric').then(m => ({ default: m.AtomicMetricPage })));
const DerivedMetricPage = lazy(() => import('@/pages/DerivedMetric').then(m => ({ default: m.DerivedMetricPage })));
const DataSourcePage = lazy(() => import('@/pages/DataSource').then(m => ({ default: m.DataSourcePage })));
const SchedulePage = lazy(() => import('@/pages/Schedule').then(m => ({ default: m.SchedulePage })));
const ProfilePage = lazy(() => import('@/pages/Profile').then(m => ({ default: m.ProfilePage })));
const Model = lazy(() => import('@/pages/Model').then(m => ({ default: m.Model })));
const Organization = lazy(() => import('@/pages/Organization').then(m => ({ default: m.Organization })));
const Dimension = lazy(() => import('@/pages/Dimension').then(m => ({ default: m.Dimension })));
const UserManagement = lazy(() => import('@/pages/UserManagement').then(m => ({ default: m.UserManagement })));
const RoleManagement = lazy(() => import('@/pages/RoleManagement').then(m => ({ default: m.RoleManagement })));
const PermissionManagement = lazy(() => import('@/pages/PermissionManagement').then(m => ({ default: m.PermissionManagement })));
const SystemConfig = lazy(() => import('@/pages/SystemConfig').then(m => ({ default: m.SystemConfig })));
const TrainingTask = lazy(() => import('@/pages/TrainingTask').then(m => ({ default: m.TrainingTask })));
const MetricsCatalog = lazy(() => import('@/pages/MetricsCatalog').then(m => ({ default: m.MetricsCatalog })));
const MetricsQuality = lazy(() => import('@/pages/MetricsQuality').then(m => ({ default: m.MetricsQuality })));
const MetricsAlert = lazy(() => import('@/pages/MetricsAlert').then(m => ({ default: m.MetricsAlert })));
const MetricsStandard = lazy(() => import('@/pages/MetricsStandard').then(m => ({ default: m.MetricsStandard })));
const MetricsMarket = lazy(() => import('@/pages/MetricsMarket').then(m => ({ default: m.MetricsMarket })));
const AuditLog = lazy(() => import('@/pages/AuditLog').then(m => ({ default: m.AuditLog })));
const SystemMonitor = lazy(() => import('@/pages/SystemMonitor').then(m => ({ default: m.SystemMonitor })));
const ModelRegistry = lazy(() => import('@/pages/ModelRegistry').then(m => ({ default: m.ModelRegistry })));
const MetricProfile = lazy(() => import('@/pages/MetricProfile').then(m => ({ default: m.MetricProfile })));
const MetricComparison = lazy(() => import('@/pages/MetricComparison').then(m => ({ default: m.MetricComparison })));
const MetricReport = lazy(() => import('@/pages/MetricReport').then(m => ({ default: m.MetricReport })));
const DataPermission = lazy(() => import('@/pages/DataPermission').then(m => ({ default: m.DataPermission })));
const SemanticSync = lazy(() => import('@/pages/SemanticSync').then(m => ({ default: m.SemanticSync })));
const Guide = lazy(() => import('@/pages/Guide').then(m => ({ default: m.Guide })));
const DashboardManage = lazy(() => import('@/pages/DashboardManage').then(m => ({ default: m.DashboardManage })));
const MetricApply = lazy(() => import('@/pages/MetricApply').then(m => ({ default: m.MetricApply })));
const DolphinScheduler = lazy(() => import('@/pages/DolphinScheduler').then(m => ({ default: m.DolphinScheduler })));
const MetricTagPage = lazy(() => import('@/pages/MetricTag').then(m => ({ default: m.MetricTagPage })));
const MyDashboard = lazy(() => import('@/pages/MyDashboard').then(m => ({ default: m.MyDashboard })));
const LineagePage = lazy(() => import('@/pages/Lineage').then(m => ({ default: m.LineagePage })));
const PipelinePage = lazy(() => import('@/pages/Pipeline').then(m => ({ default: m.PipelinePage })));
const SchemaMapperPage = lazy(() => import('@/pages/SchemaMapper').then(m => ({ default: m.SchemaMapperPage })));
const MetricParserPage = lazy(() => import('@/pages/MetricParserPage').then(m => ({ default: m.MetricParserPage })));
const DynamicDataSourcePage = lazy(() => import('@/pages/DynamicDataSource').then(m => ({ default: m.DynamicDataSourcePage })));
const DorisManagePage = lazy(() => import('@/pages/DorisManage').then(m => ({ default: m.DorisManagePage })));
const UserMappingPage = lazy(() => import('@/pages/UserMapping').then(m => ({ default: m.UserMappingPage })));

function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-500">403</h1>
        <p className="mt-4 text-xl text-gray-600">抱歉，您没有权限访问此页面</p>
        <a href="/dashboard" className="mt-6 inline-block px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
          返回首页
        </a>
      </div>
    </div>
  );
}

const loadingFallback = (
  <div className="flex items-center justify-center h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position='top-right' />
        <Suspense fallback={loadingFallback}>
          <Routes>
            <Route path='/login' element={<Login />} />
            <Route path='/' element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to='/dashboard' replace />} />
              <Route path='dashboard' element={<Dashboard />} />
              <Route path='dashboard/manage' element={<DashboardManage />} />
              <Route path='ask' element={<Ask />} />
              <Route path='messages' element={<Messages />} />
              <Route path='analysis' element={<Analysis />} />
              <Route path='metric'>
                <Route index element={<Navigate to='/metric/catalog' replace />} />
                <Route path='catalog' element={<MetricsCatalog />} />
                <Route path='atomic' element={<AtomicMetricPage />} />
                <Route path='derived' element={<DerivedMetricPage />} />
                <Route path='dimension' element={<Dimension />} />
                <Route path='tag' element={<MetricTagPage />} />
                <Route path='organization' element={<Organization />} />
                <Route path='model' element={<Model />} />
                <Route path='market' element={<MetricsMarket />} />
                <Route path='profile/:id' element={<MetricProfile />} />
                <Route path='standard' element={<MetricsStandard />} />
                <Route path='quality' element={<MetricsQuality />} />
                <Route path='alert' element={<MetricsAlert />} />
                <Route path='approval' element={<ApprovalPage />} />
                <Route path='apply' element={<MetricApply />} />
                <Route path='lineage' element={<LineagePage />} />
                <Route path='comparison' element={<MetricComparison />} />
                <Route path='report' element={<MetricReport />} />
              </Route>
              <Route path='my-dashboard' element={<MyDashboard />} />
              <Route path='guide' element={<Guide />} />
              <Route path='datasource' element={<DataSourcePage />} />
              <Route path='datasource/dynamic' element={<DynamicDataSourcePage />} />
              <Route path='datasource/doris' element={<DorisManagePage />} />
              <Route path='pipeline' element={<PipelinePage />} />
              <Route path='schedule' element={<SchedulePage />} />
              <Route path='schedule/dolphin' element={<DolphinScheduler />} />
              <Route path='profile' element={<ProfilePage />} />
              <Route path='ai'>
                <Route index element={<Navigate to='/ai/training' replace />} />
                <Route path='training' element={<TrainingTask />} />
                <Route path='models' element={<ModelRegistry />} />
                <Route path='semantic-sync' element={<SemanticSync />} />
                <Route path='schema-mapper' element={<SchemaMapperPage />} />
                <Route path='metric-parser' element={<MetricParserPage />} />
              </Route>
              <Route path='system'>
                <Route index element={<Navigate to='/system/users' replace />} />
                <Route path='users' element={<ProtectedRoute requiredRoles={['admin']}><UserManagement /></ProtectedRoute>} />
                <Route path='roles' element={<ProtectedRoute requiredRoles={['admin']}><RoleManagement /></ProtectedRoute>} />
                <Route path='permissions' element={<ProtectedRoute requiredRoles={['admin']}><PermissionManagement /></ProtectedRoute>} />
                <Route path='data-permission' element={<DataPermission />} />
                <Route path='user-mapping' element={<ProtectedRoute requiredRoles={['admin']}><UserMappingPage /></ProtectedRoute>} />
                <Route path='config' element={<ProtectedRoute requiredRoles={['admin']}><SystemConfig /></ProtectedRoute>} />
                <Route path='audit' element={<ProtectedRoute requiredRoles={['admin']}><AuditLog /></ProtectedRoute>} />
                <Route path='monitor' element={<ProtectedRoute requiredRoles={['admin']}><SystemMonitor /></ProtectedRoute>} />
              </Route>
            </Route>
            <Route path='*' element={<Navigate to='/dashboard' replace />} />
            <Route path='/403' element={<ForbiddenPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
