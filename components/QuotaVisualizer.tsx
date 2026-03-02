import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { QuotaStatus, QuotaType } from '../types';

interface Props {
  status: QuotaStatus;
}

const QuotaVisualizer: React.FC<Props> = ({ status }) => {
  const tourismRemaining = status.tourismTotal - status.tourismUsed;
  const generalRemaining = status.generalTotal - status.generalUsed;

  const tourismData = [
    { name: '已用', value: status.tourismUsed },
    { name: '剩餘', value: tourismRemaining < 0 ? 0 : tourismRemaining },
  ];

  const generalData = [
    { name: '已用', value: status.generalUsed },
    { name: '剩餘', value: generalRemaining < 0 ? 0 : generalRemaining },
  ];

  const TOURISM_COLOR = '#3b82f6'; // Blue-500
  const GENERAL_COLOR = '#10b981'; // Emerald-500
  const EMPTY_COLOR = '#e5e7eb'; // Gray-200

  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm mb-6" aria-label="額度狀態統計">
      <h2 className="text-lg font-bold text-gray-800 mb-4">額度狀態</h2>
      <div className="flex flex-row justify-around items-center">
        
        {/* Tourism Ring */}
        <div className="flex flex-col items-center">
          <div className="relative w-32 h-32" role="img" aria-label={`觀光額度：剩餘 ${tourismRemaining} 元，總額 ${status.tourismTotal} 元`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tourismData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={50}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                  stroke="none"
                  isAnimationActive={false} // Disable animation for better a11y stability if needed, or keep it.
                >
                  <Cell fill={TOURISM_COLOR} />
                  <Cell fill={EMPTY_COLOR} />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none" aria-hidden="true">
              <span className="text-xs text-gray-400">觀光</span>
              <span className="text-sm font-bold text-blue-600">NT${tourismRemaining}</span>
            </div>
          </div>
          <div className="mt-2 text-center" aria-hidden="true">
            <p className="text-sm font-semibold text-gray-700">觀光旅遊</p>
            <p className="text-xs text-gray-500">總額: {status.tourismTotal}</p>
          </div>
        </div>

        {/* General Ring */}
        <div className="flex flex-col items-center">
          <div className="relative w-32 h-32" role="img" aria-label={`自行運用額度：剩餘 ${generalRemaining} 元，總額 ${status.generalTotal} 元`}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={generalData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={50}
                  startAngle={90}
                  endAngle={-270}
                  dataKey="value"
                  stroke="none"
                  isAnimationActive={false}
                >
                  <Cell fill={GENERAL_COLOR} />
                  <Cell fill={EMPTY_COLOR} />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none" aria-hidden="true">
              <span className="text-xs text-gray-400">自行</span>
              <span className="text-sm font-bold text-emerald-600">NT${generalRemaining}</span>
            </div>
          </div>
          <div className="mt-2 text-center" aria-hidden="true">
            <p className="text-sm font-semibold text-gray-700">自行運用</p>
            <p className="text-xs text-gray-500">總額: {status.generalTotal}</p>
          </div>
        </div>

      </div>
    </section>
  );
};

export default QuotaVisualizer;