import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
const colors = [1, 2, 3, 4].map((index) => `var(--chart-${index})`);
const tooltipStyle = {
  backgroundColor: "var(--paper)",
  color: "var(--ink)",
  border: "1px solid var(--border)",
  borderRadius: 9,
};
const legend = (value: string) => (
  <span style={{ color: "var(--ink)" }}>{value}</span>
);
export function Donut({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div
      className="chart"
      role="img"
      aria-label="Composición del costo, detalle en la tabla"
    >
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={65}
            outerRadius={95}
            paddingAngle={4}
            stroke="var(--paper)"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % 4]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(v: number) => "$" + v.toFixed(2)}
            contentStyle={tooltipStyle}
            itemStyle={{ color: "var(--ink)" }}
            labelStyle={{ color: "var(--ink)" }}
          />
          <Legend formatter={legend} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
export function Bars({
  data,
  keys,
  stacked = false,
}: {
  data: Record<string, string | number>[];
  keys: string[];
  stacked?: boolean;
}) {
  return (
    <div
      className="chart"
      role="img"
      aria-label="Comparativa, detalle en las tablas"
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={data}
          margin={{ top: 20, right: 12, bottom: 5, left: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="name"
            tick={{ fill: "var(--muted)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={{ stroke: "var(--border)" }}
          />
          <YAxis
            width={45}
            tick={{ fill: "var(--muted)" }}
            axisLine={{ stroke: "var(--border)" }}
            tickLine={{ stroke: "var(--border)" }}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            itemStyle={{ color: "var(--ink)" }}
            labelStyle={{ color: "var(--ink)" }}
            cursor={{ fill: "var(--soft)" }}
          />
          <Legend formatter={legend} />
          {keys.map((key, i) => (
            <Bar
              key={key}
              dataKey={key}
              fill={colors[i % 4]}
              stackId={stacked ? "total" : undefined}
              radius={[3, 3, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
