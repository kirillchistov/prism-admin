import type { ReactNode, CSSProperties } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

export function Card({ children, className = '', style, onClick }: CardProps) {
  return (
    <div
      className={`card ${className}`}
      style={style}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

export function KPICard({ label, value, change, isPositive }: {
  label: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
}) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {change && (
        <div className={`kpi-change ${isPositive ? 'positive' : ''}`}>
          {change} {isPositive ? '↑' : '↓'}
        </div>
      )}
    </div>
  );
}

export function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="chart-card">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
