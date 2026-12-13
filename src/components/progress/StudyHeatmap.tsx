import React, { useMemo } from 'react';
import { CalendarDays, Flame } from 'lucide-react';
import { DailyActivityLog } from '../../types';
import { getTodayKey } from '../../services/storageRepository';
import { Card } from '../ui/CommonUI';

interface StudyHeatmapProps {
  dailyLogs: Record<string, DailyActivityLog>;
  streakCount: number;
  weeks?: number;
}

export const StudyHeatmap: React.FC<StudyHeatmapProps> = ({
  dailyLogs,
  streakCount,
  weeks = 16,
}) => {
  const { columns, activeDays, totalMinutes } = useMemo(() => {
    const totalDays = weeks * 7;
    const today = new Date();
    const cells: {
      key: string;
      label: string;
      minutes: number;
      vocab: number;
      practices: number;
      level: 0 | 1 | 2 | 3 | 4;
    }[] = [];

    let active = 0;
    let sumMin = 0;

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getTodayKey(d);
      const log = dailyLogs[key];
      const minutes = Math.round(log?.minutesStudied || 0);
      const vocab = log?.vocabReviewed || 0;
      const practices = log?.practicesCompleted || 0;
      const score = minutes + vocab * 1.5 + practices * 5;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (score > 0) {
        active++;
        sumMin += minutes;
        if (score >= 45) level = 4;
        else if (score >= 25) level = 3;
        else if (score >= 10) level = 2;
        else level = 1;
      }

      cells.push({
        key,
        label: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        minutes,
        vocab,
        practices,
        level,
      });
    }

    const cols: (typeof cells)[] = [];
    for (let c = 0; c < weeks; c++) {
      cols.push(cells.slice(c * 7, c * 7 + 7));
    }
    return { columns: cols, activeDays: active, totalMinutes: sumMin };
  }, [dailyLogs, weeks]);

  const cellColors: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'bg-slate-100 dark:bg-slate-800/90',
    1: 'bg-emerald-200 dark:bg-emerald-900/70',
    2: 'bg-emerald-400 dark:bg-emerald-700',
    3: 'bg-emerald-500 dark:bg-emerald-500',
    4: 'bg-emerald-600 dark:bg-emerald-400',
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-emerald-500" />
            Study Consistency Heatmap ({weeks} tuần gần nhất)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {activeDays} ngày có hoạt động học • {totalMinutes} phút ghi nhận • Streak hiện tại:{' '}
            <strong className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5">
              <Flame className="w-3 h-3 inline" /> {streakCount} ngày
            </strong>
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
          <span>Ít</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={`w-3 h-3 rounded-[3px] ${cellColors[lvl]}`} />
          ))}
          <span>Nhiều</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5">
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-1.5">
              {col.map((cell) => (
                <div
                  key={cell.key}
                  title={`${cell.label}: ${cell.minutes}p học • ${cell.vocab} từ ôn • ${cell.practices} bài tập`}
                  className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-125 cursor-default ${cellColors[cell.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
