import React, { useState, useEffect } from 'react';
import { Settings, Save, Database, Server, Bell, Shield, Globe, Brain, Loader2 } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Select } from '../components/common/Select';
import { Badge } from '../components/common/Badge';
import { configApi, CategoryConfigs, ConfigDTO } from '@/services/configApi';
import toast from 'react-hot-toast';

interface ConfigCategory {
  id: string;
  name: string;
  icon: React.ReactNode;
}

const configCategories: ConfigCategory[] = [
  { id: 'basic', name: '基础配置', icon: <Settings size={20} /> },
  { id: 'database', name: '数据库配置', icon: <Database size={20} /> },
  { id: 'server', name: '服务器配置', icon: <Server size={20} /> },
  { id: 'notification', name: '通知配置', icon: <Bell size={20} /> },
  { id: 'security', name: '安全配置', icon: <Shield size={20} /> },
  { id: 'ai', name: 'AI平台配置', icon: <Brain size={20} /> },
];

const categoryKeyMap: Record<string, Record<string, string>> = {
  basic: {
    siteName: 'site_name',
    siteDescription: 'site_description',
    companyName: 'company_name',
    contactEmail: 'contact_email',
    timeZone: 'time_zone',
    language: 'language',
  },
  database: {
    host: 'db_host',
    port: 'db_port',
    database: 'db_name',
    username: 'db_username',
    password: 'db_password',
    maxConnections: 'db_max_connections',
    connectionTimeout: 'db_connection_timeout',
  },
  server: {
    apiBaseUrl: 'api_base_url',
    uploadMaxSize: 'upload_max_size',
    cacheType: 'cache_type',
    logLevel: 'log_level',
    sessionTimeout: 'server_session_timeout',
  },
  notification: {
    emailEnabled: 'email_enabled',
    smtpHost: 'smtp_host',
    smtpPort: 'smtp_port',
    smtpUser: 'smtp_user',
    smtpPassword: 'smtp_password',
    smsEnabled: 'sms_enabled',
    dingTalkEnabled: 'dingtalk_enabled',
    wechatWorkEnabled: 'wechat_work_enabled',
  },
  security: {
    passwordMinLength: 'password_min_length',
    passwordRequireNumber: 'password_require_number',
    passwordRequireSpecial: 'password_require_special',
    passwordExpireDays: 'password_expire_days',
    loginMaxAttempts: 'login_max_attempts',
    loginLockDuration: 'login_lock_duration',
    sessionTimeout: 'security_session_timeout',
    enableTwoFactor: 'enable_two_factor',
  },
  ai: {
    openaiApiKey: 'openai_api_key',
    openaiBaseUrl: 'openai_base_url',
    openaiModel: 'openai_model',
    maxTokens: 'max_tokens',
    temperature: 'temperature',
    trainingEnabled: 'training_enabled',
    maxTrainingJobs: 'max_training_jobs',
    modelStoragePath: 'model_storage_path',
    supersonicBaseUrl: 'supersonic_base_url',
    supersonicAgentId: 'supersonic_agent_id',
    supersonicUsername: 'supersonic_username',
    supersonicPassword: 'supersonic_password',
  },
};

const booleanKeys = new Set([
  'email_enabled', 'sms_enabled', 'dingtalk_enabled', 'wechat_work_enabled',
  'password_require_number', 'password_require_special', 'enable_two_factor',
  'training_enabled',
]);

const toBool = (val: string | undefined): boolean => val === 'true' || val === '1';

export const SystemConfig: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState('basic');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [configMap, setConfigMap] = useState<Record<string, string>>({});
  const [encryptedKeys, setEncryptedKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [basicConfig, setBasicConfig] = useState({
    siteName: '',
    siteDescription: '',
    companyName: '',
    contactEmail: '',
    timeZone: '',
    language: '',
  });

  const [databaseConfig, setDatabaseConfig] = useState({
    host: '',
    port: '',
    database: '',
    username: '',
    password: '',
    maxConnections: '',
    connectionTimeout: '',
  });

  const [serverConfig, setServerConfig] = useState({
    apiBaseUrl: '',
    uploadMaxSize: '',
    cacheType: '',
    logLevel: '',
    sessionTimeout: '',
  });

  const [notificationConfig, setNotificationConfig] = useState({
    emailEnabled: false,
    smtpHost: '',
    smtpPort: '',
    smtpUser: '',
    smtpPassword: '',
    smsEnabled: false,
    dingTalkEnabled: false,
    wechatWorkEnabled: false,
  });

  const [securityConfig, setSecurityConfig] = useState({
    passwordMinLength: '',
    passwordRequireNumber: false,
    passwordRequireSpecial: false,
    passwordExpireDays: '',
    loginMaxAttempts: '',
    loginLockDuration: '',
    sessionTimeout: '',
    enableTwoFactor: false,
  });

  const [aiConfig, setAiConfig] = useState({
    openaiApiKey: '',
    openaiBaseUrl: '',
    openaiModel: '',
    maxTokens: '',
    temperature: '',
    trainingEnabled: false,
    maxTrainingJobs: '',
    modelStoragePath: '',
    supersonicBaseUrl: '',
    supersonicAgentId: '',
    supersonicUsername: '',
    supersonicPassword: '',
  });

  const loadConfig = async () => {
    try {
      setLoading(true);
      const groups = await configApi.listAllGrouped();
      const map: Record<string, string> = {};
      const encrypted = new Set<string>();

      groups.forEach((group) => {
        group.configs.forEach((config) => {
          map[config.configKey] = config.configValue;
          if (config.encrypted === 1) {
            encrypted.add(config.configKey);
          }
        });
      });

      setConfigMap(map);
      setEncryptedKeys(encrypted);

      setBasicConfig({
        siteName: map['site_name'] || '',
        siteDescription: map['site_description'] || '',
        companyName: map['company_name'] || '',
        contactEmail: map['contact_email'] || '',
        timeZone: map['time_zone'] || '',
        language: map['language'] || '',
      });

      setDatabaseConfig({
        host: map['db_host'] || '',
        port: map['db_port'] || '',
        database: map['db_name'] || '',
        username: map['db_username'] || '',
        password: encrypted.has('db_password') ? '******' : (map['db_password'] || ''),
        maxConnections: map['db_max_connections'] || '',
        connectionTimeout: map['db_connection_timeout'] || '',
      });

      setServerConfig({
        apiBaseUrl: map['api_base_url'] || '',
        uploadMaxSize: map['upload_max_size'] || '',
        cacheType: map['cache_type'] || '',
        logLevel: map['log_level'] || '',
        sessionTimeout: map['server_session_timeout'] || '',
      });

      setNotificationConfig({
        emailEnabled: toBool(map['email_enabled']),
        smtpHost: map['smtp_host'] || '',
        smtpPort: map['smtp_port'] || '',
        smtpUser: map['smtp_user'] || '',
        smtpPassword: encrypted.has('smtp_password') ? '******' : (map['smtp_password'] || ''),
        smsEnabled: toBool(map['sms_enabled']),
        dingTalkEnabled: toBool(map['dingtalk_enabled']),
        wechatWorkEnabled: toBool(map['wechat_work_enabled']),
      });

      setSecurityConfig({
        passwordMinLength: map['password_min_length'] || '',
        passwordRequireNumber: toBool(map['password_require_number']),
        passwordRequireSpecial: toBool(map['password_require_special']),
        passwordExpireDays: map['password_expire_days'] || '',
        loginMaxAttempts: map['login_max_attempts'] || '',
        loginLockDuration: map['login_lock_duration'] || '',
        sessionTimeout: map['security_session_timeout'] || '',
        enableTwoFactor: toBool(map['enable_two_factor']),
      });

      setAiConfig({
        openaiApiKey: encrypted.has('openai_api_key') ? '******' : (map['openai_api_key'] || ''),
        openaiBaseUrl: map['openai_base_url'] || '',
        openaiModel: map['openai_model'] || '',
        maxTokens: map['max_tokens'] || '',
        temperature: map['temperature'] || '',
        trainingEnabled: toBool(map['training_enabled']),
        maxTrainingJobs: map['max_training_jobs'] || '',
        modelStoragePath: map['model_storage_path'] || '',
        supersonicBaseUrl: map['supersonic_base_url'] || '',
        supersonicAgentId: map['supersonic_agent_id'] || '',
        supersonicUsername: map['supersonic_username'] || '',
        supersonicPassword: encrypted.has('supersonic_password') ? '******' : (map['supersonic_password'] || ''),
      });
    } catch (error: unknown) {
      toast.error('加载配置失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const getCurrentConfig = (category: string): Record<string, string | boolean> => {
    switch (category) {
      case 'basic': return basicConfig;
      case 'database': return databaseConfig;
      case 'server': return serverConfig;
      case 'notification': return notificationConfig;
      case 'security': return securityConfig;
      case 'ai': return aiConfig;
      default: return {};
    }
  };

  const handleSave = async (category: string) => {
    try {
      setSaving(true);
      const keyMap = categoryKeyMap[category];
      const currentConfig = getCurrentConfig(category);
      const items = Object.entries(keyMap)
        .map(([stateKey, configKey]) => {
          const value = currentConfig[stateKey];
          if (encryptedKeys.has(configKey) && value === '******') {
            return null;
          }
          return { configKey, configValue: String(value) };
        })
        .filter((item): item is { configKey: string; configValue: string } => item !== null);

      await configApi.batchUpdate(items);
      toast.success('保存成功');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: unknown) {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    loadConfig();
  };

  const renderBasicConfig = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">站点名称</label>
          <Input
            value={basicConfig.siteName}
            onChange={(e) => setBasicConfig({ ...basicConfig, siteName: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">公司名称</label>
          <Input
            value={basicConfig.companyName}
            onChange={(e) => setBasicConfig({ ...basicConfig, companyName: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">站点描述</label>
          <textarea
            value={basicConfig.siteDescription}
            onChange={(e) => setBasicConfig({ ...basicConfig, siteDescription: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">联系邮箱</label>
          <Input
            type="email"
            value={basicConfig.contactEmail}
            onChange={(e) => setBasicConfig({ ...basicConfig, contactEmail: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">时区</label>
          <Select
            value={basicConfig.timeZone}
            onChange={(val) => setBasicConfig({ ...basicConfig, timeZone: val as string })}
            options={[
              { value: 'Asia/Shanghai', label: '亚洲/上海 (UTC+8)' },
              { value: 'Asia/Tokyo', label: '亚洲/东京 (UTC+9)' },
              { value: 'America/New_York', label: '美洲/纽约 (UTC-5)' },
              { value: 'Europe/London', label: '欧洲/伦敦 (UTC+0)' },
            ]}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">语言</label>
          <Select
            value={basicConfig.language}
            onChange={(val) => setBasicConfig({ ...basicConfig, language: val as string })}
            options={[
              { value: 'zh-CN', label: '简体中文' },
              { value: 'en-US', label: 'English' },
            ]}
          />
        </div>
      </div>
    </div>
  );

  const renderDatabaseConfig = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">主机地址</label>
          <Input
            value={databaseConfig.host}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, host: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">端口</label>
          <Input
            value={databaseConfig.port}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, port: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">数据库名</label>
          <Input
            value={databaseConfig.database}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, database: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">用户名</label>
          <Input
            value={databaseConfig.username}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, username: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">密码</label>
          <Input
            type="password"
            value={databaseConfig.password}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, password: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">最大连接数</label>
          <Input
            value={databaseConfig.maxConnections}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, maxConnections: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">连接超时(ms)</label>
          <Input
            value={databaseConfig.connectionTimeout}
            onChange={(e) => setDatabaseConfig({ ...databaseConfig, connectionTimeout: e.target.value })}
          />
        </div>
      </div>
    </div>
  );

  const renderServerConfig = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">API基础地址</label>
          <Input
            value={serverConfig.apiBaseUrl}
            onChange={(e) => setServerConfig({ ...serverConfig, apiBaseUrl: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">文件上传最大大小(MB)</label>
          <Input
            value={serverConfig.uploadMaxSize}
            onChange={(e) => setServerConfig({ ...serverConfig, uploadMaxSize: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">缓存类型</label>
          <Select
            value={serverConfig.cacheType}
            onChange={(val) => setServerConfig({ ...serverConfig, cacheType: val as string })}
            options={[
              { value: 'redis', label: 'Redis' },
              { value: 'memory', label: '内存' },
              { value: 'memcached', label: 'Memcached' },
            ]}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">日志级别</label>
          <Select
            value={serverConfig.logLevel}
            onChange={(val) => setServerConfig({ ...serverConfig, logLevel: val as string })}
            options={[
              { value: 'debug', label: 'Debug' },
              { value: 'info', label: 'Info' },
              { value: 'warn', label: 'Warn' },
              { value: 'error', label: 'Error' },
            ]}
          />
        </div>
      </div>
    </div>
  );

  const renderNotificationConfig = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 mb-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationConfig.emailEnabled}
            onChange={(e) => setNotificationConfig({ ...notificationConfig, emailEnabled: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用邮件通知</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationConfig.smsEnabled}
            onChange={(e) => setNotificationConfig({ ...notificationConfig, smsEnabled: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用短信通知</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationConfig.dingTalkEnabled}
            onChange={(e) => setNotificationConfig({ ...notificationConfig, dingTalkEnabled: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用钉钉通知</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={notificationConfig.wechatWorkEnabled}
            onChange={(e) => setNotificationConfig({ ...notificationConfig, wechatWorkEnabled: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用企业微信通知</span>
        </label>
      </div>

      {notificationConfig.emailEnabled && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP主机</label>
            <Input
              value={notificationConfig.smtpHost}
              onChange={(e) => setNotificationConfig({ ...notificationConfig, smtpHost: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP端口</label>
            <Input
              value={notificationConfig.smtpPort}
              onChange={(e) => setNotificationConfig({ ...notificationConfig, smtpPort: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP用户</label>
            <Input
              value={notificationConfig.smtpUser}
              onChange={(e) => setNotificationConfig({ ...notificationConfig, smtpUser: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP密码</label>
            <Input
              type="password"
              value={notificationConfig.smtpPassword}
              onChange={(e) => setNotificationConfig({ ...notificationConfig, smtpPassword: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );

  const renderSecurityConfig = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">密码最小长度</label>
          <Input
            value={securityConfig.passwordMinLength}
            onChange={(e) => setSecurityConfig({ ...securityConfig, passwordMinLength: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">密码过期天数</label>
          <Input
            value={securityConfig.passwordExpireDays}
            onChange={(e) => setSecurityConfig({ ...securityConfig, passwordExpireDays: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">最大登录尝试次数</label>
          <Input
            value={securityConfig.loginMaxAttempts}
            onChange={(e) => setSecurityConfig({ ...securityConfig, loginMaxAttempts: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">登录锁定时长(分钟)</label>
          <Input
            value={securityConfig.loginLockDuration}
            onChange={(e) => setSecurityConfig({ ...securityConfig, loginLockDuration: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">会话超时(秒)</label>
          <Input
            value={securityConfig.sessionTimeout}
            onChange={(e) => setSecurityConfig({ ...securityConfig, sessionTimeout: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 pt-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={securityConfig.passwordRequireNumber}
            onChange={(e) => setSecurityConfig({ ...securityConfig, passwordRequireNumber: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">密码必须包含数字</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={securityConfig.passwordRequireSpecial}
            onChange={(e) => setSecurityConfig({ ...securityConfig, passwordRequireSpecial: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">密码必须包含特殊字符</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={securityConfig.enableTwoFactor}
            onChange={(e) => setSecurityConfig({ ...securityConfig, enableTwoFactor: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用双因素认证</span>
        </label>
      </div>
    </div>
  );

  const renderAiConfig = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">OpenAI API Key</label>
          <Input
            type="password"
            value={aiConfig.openaiApiKey}
            onChange={(e) => setAiConfig({ ...aiConfig, openaiApiKey: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">OpenAI API Base URL</label>
          <Input
            value={aiConfig.openaiBaseUrl}
            onChange={(e) => setAiConfig({ ...aiConfig, openaiBaseUrl: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">默认模型</label>
          <Select
            value={aiConfig.openaiModel}
            onChange={(val) => setAiConfig({ ...aiConfig, openaiModel: val as string })}
            options={[
              { value: 'gpt-4', label: 'GPT-4' },
              { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
              { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
            ]}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">最大Token数</label>
          <Input
            value={aiConfig.maxTokens}
            onChange={(e) => setAiConfig({ ...aiConfig, maxTokens: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">温度(Temperature)</label>
          <Input
            value={aiConfig.temperature}
            onChange={(e) => setAiConfig({ ...aiConfig, temperature: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">最大训练任务数</label>
          <Input
            value={aiConfig.maxTrainingJobs}
            onChange={(e) => setAiConfig({ ...aiConfig, maxTrainingJobs: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">模型存储路径</label>
          <Input
            value={aiConfig.modelStoragePath}
            onChange={(e) => setAiConfig({ ...aiConfig, modelStoragePath: e.target.value })}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={aiConfig.trainingEnabled}
            onChange={(e) => setAiConfig({ ...aiConfig, trainingEnabled: e.target.checked })}
            className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
          />
          <span className="text-sm font-medium text-gray-700">启用AI训练功能</span>
        </label>
      </div>

      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-purple-500" />
          SuperSonic 智能问数配置
        </h3>
        <p className="text-xs text-gray-500 mb-4">
          配置 SuperSonic 服务地址后，智能问数将通过 SuperSonic 语义层执行真实数据查询；留空则使用内置 LLM 模式
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">服务地址</label>
            <Input
              value={aiConfig.supersonicBaseUrl}
              onChange={(e) => setAiConfig({ ...aiConfig, supersonicBaseUrl: e.target.value })}
              placeholder="http://localhost:9080"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Agent ID</label>
            <Input
              value={aiConfig.supersonicAgentId}
              onChange={(e) => setAiConfig({ ...aiConfig, supersonicAgentId: e.target.value })}
              placeholder="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">用户名</label>
            <Input
              value={aiConfig.supersonicUsername}
              onChange={(e) => setAiConfig({ ...aiConfig, supersonicUsername: e.target.value })}
              placeholder="admin"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">密码</label>
            <Input
              type="password"
              value={aiConfig.supersonicPassword}
              onChange={(e) => setAiConfig({ ...aiConfig, supersonicPassword: e.target.value })}
              placeholder="SuperSonic 登录密码"
            />
          </div>
        </div>
        {aiConfig.supersonicBaseUrl && (
          <div className="mt-3 p-3 bg-purple-50 rounded-lg text-xs text-purple-700">
            ✅ SuperSonic 已启用 — 智能问数将通过语义层查询真实数据
          </div>
        )}
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeCategory) {
      case 'basic':
        return renderBasicConfig();
      case 'database':
        return renderDatabaseConfig();
      case 'server':
        return renderServerConfig();
      case 'notification':
        return renderNotificationConfig();
      case 'security':
        return renderSecurityConfig();
      case 'ai':
        return renderAiConfig();
      default:
        return null;
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">系统配置</h1>
        <p className="text-sm text-gray-500 mt-1">管理系统全局配置参数</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow">
          <nav className="p-4 space-y-1">
            {configCategories.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeCategory === category.id
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className={activeCategory === category.id ? 'text-emerald-600' : 'text-gray-400'}>
                  {category.icon}
                </span>
                <span className="font-medium">{category.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="lg:col-span-3 bg-white rounded-lg shadow">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">
                {configCategories.find(c => c.id === activeCategory)?.name}
              </h2>
              {saveSuccess && (
                <Badge status="success" className="flex items-center gap-1">
                  <Save size={14} />
                  保存成功
                </Badge>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="animate-spin h-8 w-8 text-emerald-600" />
                <span className="ml-2 text-gray-500">加载配置中...</span>
              </div>
            ) : (
              renderContent()
            )}

            <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end gap-3">
              <Button variant="secondary" onClick={handleReset} disabled={loading}>重置</Button>
              <Button onClick={() => handleSave(activeCategory)} disabled={saving || loading}>
                {saving ? <Loader2 size={18} className="mr-1 animate-spin" /> : <Save size={18} className="mr-1" />}
                保存配置
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
