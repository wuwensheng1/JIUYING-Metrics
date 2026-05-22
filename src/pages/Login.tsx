import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useAuthStore, authService } from '@/stores/authStore';
import { LogIn, AlertCircle, Loader } from 'lucide-react';
import toast from 'react-hot-toast';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('remembered_username');
    if (saved) {
      setUsername(saved);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('请输入用户名和密码');
      return;
    }

    setLoading(true);

    try {
      const result = await authService.login(username, password);

      if (result.success && result.user && result.token) {
        if (rememberMe) {
          localStorage.setItem('remembered_username', username);
        } else {
          localStorage.removeItem('remembered_username');
        }
        login(result.user, result.token, result.refreshToken);
        toast.success(`欢迎回来，${result.user.name}！`);
        navigate('/');
      } else {
        setError(result.message || '登录失败');
        toast.error(result.message || '登录失败');
      }
    } catch (err: unknown) {
      setError('登录过程中发生错误');
      toast.error('登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
            <svg className="w-10 h-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">数据中台指标管理平台</h1>
          <p className="text-gray-500 mt-2">Enterprise Metric Management Platform</p>
        </div>

        <Card className="shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">用户登录</h2>
              <p className="text-sm text-gray-500">请输入您的账号信息</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <Input
              label="用户名"
              placeholder="请输入用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />

            <Input
              type="password"
              label="密码"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 text-primary rounded border-gray-300" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                <span className="text-gray-600">记住密码</span>
              </label>
              <button type="button" onClick={() => toast('请联系管理员重置密码', { icon: 'ℹ️' })} className="text-primary hover:underline">忘记密码？</button>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader size={18} className="animate-spin mr-2" />
                  登录中...
                </>
              ) : (
                <>
                  <LogIn size={18} className="mr-2" />
                  登录
                </>
              )}
            </Button>

            {import.meta.env.DEV && (
              <div className="pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-400 text-center mb-3">测试账号（密码均为 123456）</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-gray-50 rounded">
                    <div className="font-medium text-gray-700">管理员</div>
                    <div className="text-gray-500">admin</div>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <div className="font-medium text-gray-700">指标管理员</div>
                    <div className="text-gray-500">zhangsan</div>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <div className="font-medium text-gray-700">业务分析师</div>
                    <div className="text-gray-500">lisi</div>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <div className="font-medium text-gray-700">数据工程师</div>
                    <div className="text-gray-500">wangwu</div>
                  </div>
                </div>
              </div>
            )}
          </form>
        </Card>

        <p className="text-center text-sm text-gray-400 mt-6">
          © 2024 数据中台指标管理平台. All rights reserved.
        </p>
      </div>
    </div>
  );
};
