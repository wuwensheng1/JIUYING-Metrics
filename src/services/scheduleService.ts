import { scheduleApi, ScheduleTaskDTO } from './scheduleApi';

export interface TaskExecution {
  id: number;
  taskId: number;
  status: 'running' | 'success' | 'failed' | 'cancelled';
  startTime: string;
  endTime?: string;
  duration?: number;
  recordsProcessed?: number;
  errorMessage?: string;
  logs: TaskLog[];
}

export interface TaskLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

type CronField = number[];

function parseCronField(field: string, min: number, max: number): CronField {
  const values: number[] = [];
  const parts = field.split(',');

  for (const part of parts) {
    if (part === '*') {
      for (let i = min; i <= max; i++) values.push(i);
    } else if (part.includes('/')) {
      const [range, stepStr] = part.split('/');
      const step = parseInt(stepStr, 10);
      let start = min;
      let end = max;

      if (range !== '*') {
        if (range.includes('-')) {
          const [rStart, rEnd] = range.split('-').map(Number);
          start = rStart;
          end = rEnd;
        } else {
          start = parseInt(range, 10);
        }
      }

      for (let i = start; i <= end; i += step) {
        values.push(i);
      }
    } else if (part.includes('-')) {
      const [start, end] = part.split('-').map(Number);
      for (let i = start; i <= end; i++) values.push(i);
    } else {
      values.push(parseInt(part, 10));
    }
  }

  return [...new Set(values)].sort((a, b) => a - b);
}

function findNext(values: CronField, current: number, wrap: boolean): { value: number; wrapped: boolean } {
  const next = values.find(v => v >= current);
  if (next !== undefined) return { value: next, wrapped: false };
  if (wrap && values.length > 0) return { value: values[0], wrapped: true };
  return { value: current, wrapped: false };
}

class ScheduleService {

  async executeTask(taskId: number): Promise<void> {
    await scheduleApi.start(taskId);
  }

  async stopTask(taskId: number): Promise<void> {
    await scheduleApi.stop(taskId);
  }

  async getTaskLogs(taskId: number, page = 1, size = 20) {
    return scheduleApi.listLogs(taskId, page, size);
  }

  parseCronExpression(cron: string): {
    nextRuns: string[];
    description: string;
  } {
    const parts = cron.trim().split(/\s+/);
    if (parts.length !== 5) {
      return { nextRuns: [], description: `无效的cron表达式: ${cron}` };
    }

    const minutes = parseCronField(parts[0], 0, 59);
    const hours = parseCronField(parts[1], 0, 23);
    const daysOfMonth = parseCronField(parts[2], 1, 31);
    const months = parseCronField(parts[3], 1, 12);
    const daysOfWeek = parseCronField(parts[4], 0, 6);

    const nextRuns: string[] = [];
    const now = new Date();
    now.setSeconds(0, 0);

    let candidate = new Date(now.getTime() + 60000);

    const maxIterations = 525600;
    let iterations = 0;

    while (nextRuns.length < 5 && iterations < maxIterations) {
      iterations++;

      const month = candidate.getMonth() + 1;
      const day = candidate.getDate();
      const hour = candidate.getHours();
      const minute = candidate.getMinutes();
      const dow = candidate.getDay();

      if (!months.includes(month)) {
        candidate = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 1, 0, 0);
        continue;
      }

      if (!daysOfMonth.includes(day)) {
        candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day + 1, 0, 0);
        continue;
      }

      if (parts[4] !== '*' && !daysOfWeek.includes(dow)) {
        candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day + 1, 0, 0);
        continue;
      }

      if (!hours.includes(hour)) {
        const nextHour = findNext(hours, hour + 1, true);
        if (nextHour.wrapped) {
          candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day + 1, nextHour.value, 0);
        } else {
          candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day, nextHour.value, minutes[0]);
        }
        continue;
      }

      if (!minutes.includes(minute)) {
        const nextMinute = findNext(minutes, minute + 1, true);
        if (nextMinute.wrapped) {
          const nextHour = findNext(hours, hour + 1, true);
          if (nextHour.wrapped) {
            candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day + 1, nextHour.value, minutes[0]);
          } else {
            candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day, nextHour.value, minutes[0]);
          }
        } else {
          candidate = new Date(candidate.getFullYear(), candidate.getMonth(), day, hour, nextMinute.value);
        }
        continue;
      }

      nextRuns.push(candidate.toLocaleString('zh-CN'));
      candidate = new Date(candidate.getTime() + 60000);
    }

    const description = this.describeCron(parts);

    return { nextRuns, description };
  }

  private describeCron(parts: string[]): string {
    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    if (minute === '0' && hour === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return '每小时整点执行';
    }
    if (minute.startsWith('*/') && hour === '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      const interval = minute.split('/')[1];
      return `每${interval}分钟执行`;
    }
    if (hour.startsWith('*/') && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      const interval = hour.split('/')[1];
      return `每${interval}小时执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      return `每天 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '0') {
      return `每周日 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '1') {
      return `每周一 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek !== '*') {
      const dayNames = ['日', '一', '二', '三', '四', '五', '六'];
      return `每周${dayNames[parseInt(dayOfWeek, 10)]} ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth === '1' && month === '*' && dayOfWeek === '*') {
      return `每月1日 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth !== '*' && month === '*' && dayOfWeek === '*') {
      return `每月${dayOfMonth}日 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    if (minute !== '*' && hour !== '*' && dayOfMonth !== '*' && month !== '*' && dayOfWeek === '*') {
      return `每年${month}月${dayOfMonth}日 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')} 执行`;
    }
    return `自定义调度: ${parts.join(' ')}`;
  }
}

export const scheduleService = new ScheduleService();
