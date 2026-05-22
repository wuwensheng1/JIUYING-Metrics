import { useState, useCallback } from 'react';
import { nl2sqlService, QueryIntent, GeneratedSQL, QueryResult } from '../services/nl2sqlService';

interface UseNl2SqlReturn {
  loading: boolean;
  steps: Array<{ step: string; status: string; detail?: string; icon: string }>;
  intent: QueryIntent | null;
  sql: GeneratedSQL | null;
  result: QueryResult | null;
  interpretation: string;
  query: (question: string) => Promise<void>;
  reset: () => void;
}

export const useNl2Sql = (): UseNl2SqlReturn => {
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<any[]>([]);
  const [intent, setIntent] = useState<QueryIntent | null>(null);
  const [sql, setSql] = useState<GeneratedSQL | null>(null);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [interpretation, setInterpretation] = useState('');

  const query = useCallback(async (question: string) => {
    if (!question.trim()) return;

    setLoading(true);
    setSteps([]);
    setIntent(null);
    setSql(null);
    setResult(null);
    setInterpretation('');

    try {
      const processSteps = [
        { step: '意图识别', status: 'processing', icon: '🎯' },
        { step: 'SQL生成', status: 'pending', icon: '💻' },
        { step: '查询执行', status: 'pending', icon: '⚡' },
        { step: '结果解读', status: 'pending', icon: '📊' },
      ];

      setSteps([...processSteps]);

      await new Promise(resolve => setTimeout(resolve, 300));

      const analyzedIntent = await nl2sqlService.analyzeIntent(question);
      setIntent(analyzedIntent);
      setSteps(prev => prev.map((s, i) =>
        i === 0 ? { ...s, status: 'completed', detail: `识别为${analyzedIntent.intent}类型` } : s
      ));

      await new Promise(resolve => setTimeout(resolve, 200));

      const generatedSql = await nl2sqlService.generateSQL(analyzedIntent);
      setSql(generatedSql);
      setSteps(prev => prev.map((s, i) =>
        i === 1 ? { ...s, status: 'completed', detail: `生成SQL，置信度${generatedSql.confidence}%` } : s
      ));

      await new Promise(resolve => setTimeout(resolve, 200));

      const queryResult = await nl2sqlService.executeQuery(generatedSql);
      setResult(queryResult);
      setSteps(prev => prev.map((s, i) =>
        i === 2 ? { ...s, status: 'completed', detail: `返回${queryResult.rows.length}条记录` } : s
      ));

      await new Promise(resolve => setTimeout(resolve, 200));

      const interpreted = await nl2sqlService.generateInterpretation(queryResult, analyzedIntent);
      setInterpretation(interpreted);
      setSteps(prev => prev.map((s, i) =>
        i === 3 ? { ...s, status: 'completed', detail: '解读完成' } : s
      ));

    } catch (error: unknown) {
      console.error('Query error:', error);
      setSteps(prev => prev.map(s =>
        s.status === 'processing' ? { ...s, status: 'error' } : s
      ));
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setLoading(false);
    setSteps([]);
    setIntent(null);
    setSql(null);
    setResult(null);
    setInterpretation('');
  }, []);

  return {
    loading,
    steps,
    intent,
    sql,
    result,
    interpretation,
    query,
    reset,
  };
};
