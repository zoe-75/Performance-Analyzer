import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
  Cell
} from "recharts";

const chartName = (name, maxLength = 23) => {
  const parts = String(name || "").toUpperCase().split(/\s+/);
  const displayName =
    parts.length > 2 ? `${parts[0]} ${parts[parts.length - 1]}` : parts.join(" ");

  return displayName.length > maxLength
    ? `${displayName.slice(0, maxLength - 2)}...`
    : displayName;
};

const formatRate = (value) => `${Number(value).toFixed(2)}%`;

const useIsMobileChart = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 700px)").matches
      : false
  );

  useEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const update = () => setIsMobile(query.matches);

    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isMobile;
};

export default function Charts({ title, xLabel, data, rateKey }) {
  const isMobile = useIsMobileChart();

  const rowPitch = isMobile ? 24 : 22;
  const verticalChrome = isMobile ? 98 : 108;
  const minChartHeight = isMobile ? 380 : 430;
  const height = Math.max(minChartHeight, data.length * rowPitch + verticalChrome);

  return (
    <section className="chart-card">
      <div className="chart-title">{title}</div>

      <div className="chart-wrap" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <CartesianGrid stroke="#d8d8d8" horizontal={false} />

            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={formatRate}
            />

            <YAxis
              type="category"
              dataKey="name"
              interval={0}
              tickFormatter={(name) => chartName(name)}
            />

            <Tooltip formatter={(v) => [formatRate(v), xLabel]} />

            <Bar dataKey={rateKey}>
              <LabelList dataKey={rateKey} position="right" />
              {data.map((entry, index) => (
                <Cell key={index} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}