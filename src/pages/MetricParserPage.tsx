import React, { useState, useEffect } from 'react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Badge } from '@/components/common/Badge';
import { Search, Zap, CheckCircle, XCircle, List } from 'lucide-react';
import { metricParserApi, ParseResultDTO, CanParseResultDTO, PatternDTO } from '@/services/metricParserApi';
import toast from 'react-hot-toast';

export const MetricParserPage: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResultDTO | null>(null);
  const [canParseResult, setCanParseResult] = useState<CanParseResultDTO | null>(null);
  const [patterns, setPatterns] = useState<PatternDTO[]>([]);

  useEffect(() => {
    fetchPatterns();
  }, []);

  const fetchPatterns = async () => {
    try {
      const data = await metricParserApi.getPatterns();
      setPatterns(data);
    } catch {
      toast.error('获取解析模式失败');
    }
  };

  const handleParse = async () => {
    if (!question.trim()) {
      toast.error('请输入自然语言问题');
      return;
    }

    setLoading(true);
    setParseResult(null);
    setCanParseResult(null);

    try {
      const result = await metricParserApi.parseAndQuery({ question });
      setParseResult(result);
      setCanParseResult({ canParse: true, confidence: 1 });
      toast.success('解析完成');
    } catch {
      toast.error('解析失败，请重试');
      setCanParseResult({ canParse: false, confidence: 0 });
    } finally {
      setLoading(false);
    }
  };

  const handleCanParse = async () => {
    if (!question.trim()) {
      toast.error('请输入自然语言问题');
      return;
    }

    setChecking(true);
    setCanParseResult(null);

    try {
      const result = await metricParserApi.canParse(question);
      setCanParseResult(result);
      if (result.canParse) {
        toast.success('该问题可以被解析');
      } else {
        toast.error('该问题无法被解析');
      }
    } catch {
      setCanParseResult({ canParse: false, confidence: 0 });
      toast.error('检查失败');
    } finally {
      setChecking(false);
    }
  };

  const handlePatternClick = (pattern: PatternDTO) => {
    if (pattern.example) {
      setQuestion(pattern.example);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">指标语义解析</h1>
        <p className="text-gray-500 mt-1">输入自然语言问题，自动解析为指标查询并生成SQL</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">自然语言问题</label>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="请输入您的业务问题，例如：华东区本月销售额是多少？"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 placeholder-gray-400"
                />
              </div>

              <div className="flex items-center gap-3">
                <Button onClick={handleParse} loading={loading} className="px-6">
                  <Zap size={16} className="mr-2" />
                  解析
                </Button>
                <Button variant="secondary" onClick={handleCanParse} loading={checking}>
                  <Search size={16} className="mr-2" />
                  检查可解析性
                </Button>
                {canParseResult && (
                  <div className="flex items-center gap-1.5 ml-2">
                    {canParseResult.canParse ? (
                      <>
                        <CheckCircle size={20} className="text-emerald-500" />
                        <span className="text-sm font-medium text-emerald-600">可解析</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={20} className="text-red-500" />
                        <span className="text-sm font-medium text-red-600">不可解析</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {parseResult && (
            <div className="space-y-4">
              <Card title="匹配指标信息">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <span className="text-xs text-gray-500">指标编码</span>
                    <p className="text-sm font-medium text-gray-900 mt-0.5">{parseResult.metricCode}</p>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">指标名称</span>
                    <p className="text-sm font-medium text-gray-900 mt-0.5">{parseResult.metricName}</p>
                  </div>
                  {parseResult.dimensions && parseResult.dimensions.length > 0 && (
                    <div>
                      <span className="text-xs text-gray-500">维度</span>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {parseResult.dimensions.map((d) => (
                          <Badge key={d} status="info">{d}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {parseResult.sql && (
                <Card
                  title={
                    <div className="flex items-center justify-between w-full">
                      <span className="flex items-center gap-2">生成的 SQL</span>
                      <Badge status="success">已生成</Badge>
                    </div>
                  }
                >
                  <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm font-mono">
                    {parseResult.sql}
                  </pre>
                </Card>
              )}

              {parseResult.filters && Object.keys(parseResult.filters).length > 0 && (
                <Card title="过滤条件">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(parseResult.filters).map(([key, value]) => (
                      <div key={key}>
                        <span className="text-xs text-gray-500">{key}</span>
                        <p className="text-sm font-medium text-gray-900 mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {!parseResult && !canParseResult && (
            <Card>
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <Search size={64} className="mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">输入问题开始解析</h3>
                <p className="text-sm text-center max-w-md">
                  输入自然语言问题，系统将自动匹配指标、生成SQL并执行查询
                </p>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card title={
            <div className="flex items-center gap-2">
              <List size={18} />
              <span>支持的解析模式</span>
            </div>
          }>
            <div className="space-y-3">
              {patterns.map((pattern) => (
                <div
                  key={pattern.id}
                  onClick={() => handlePatternClick(pattern)}
                  className="p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50/30 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Badge status="info" size="sm">{pattern.category}</Badge>
                    <span className="text-sm font-medium text-gray-700">{pattern.pattern}</span>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{pattern.description}</p>
                  {pattern.example && (
                    <div className="mt-2">
                      <span className="text-[10px] px-2 py-0.5 bg-white border border-gray-200 rounded-full text-gray-500">
                        {pattern.example}
                      </span>
                    </div>
                  )}
                </div>
              ))}
              {patterns.length === 0 && (
                <div className="text-center py-6 text-gray-400">
                  <List size={32} className="mx-auto mb-2" />
                  <p className="text-sm">暂无解析模式</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
