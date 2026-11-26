import Link from "next/link";
import { ArrowUpRight, FolderKanban } from "lucide-react";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { ChartPoint } from "./dashboard-data";

export function OverviewChart({ points }: { readonly points: readonly ChartPoint[] }) {
  return (
    <section className="panel dashboard-chart-panel">
      <div className="section-heading">
        <div>
          <h2>Project overview</h2>
          <p>Progress across active projects</p>
        </div>
        <Link href="/reports">View report <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {points.length > 0 ? (
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={[...points]} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#edf0f5" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#939baa" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: "#939baa" }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Line type="monotone" dataKey="progress" stroke="#2875f0" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart-empty">
          <div className="chart-empty-copy">
            <span className="chart-empty-icon"><FolderKanban size={17} aria-hidden="true" /></span>
            <span>Project progress will appear here as your team works.</span>
          </div>
          <div className="chart-empty-baseline" aria-hidden="true">
            {[30, 51, 42, 69, 54, 82, 61, 45, 73, 58, 76, 64].map((height, index) => (
              <i key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
