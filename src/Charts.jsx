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
  const parts = String(name || "")
    .toUpperCase()
    .split(/\s+/);

  const displayName =
    parts.length > 2
      ? `${parts[0]} ${parts[parts.length - 1]}`
      : parts.join(" ");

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

    const update = () => {
      setIsMobile(query.matches);
    };

    update();

    query.addEventListener("change", update);

    return () => {
      query.removeEventListener("change", update);
    };
  }, []);

  return isMobile;
};

export default function Charts({
  title,
  xLabel,
  data,
  rateKey
}) {
  const isMobile = useIsMobileChart();

  const rowPitch = isMobile ? 24 : 22;
  const verticalChrome = isMobile ? 98 : 108;
  const minChartHeight = isMobile ? 380 : 430;

  const height = Math.max(
    minChartHeight,
    data.length * rowPitch + verticalChrome
  );

  const axisWidth = isMobile ? 115 : 180;
  const tickFont = isMobile ? 9.5 : 11;
  const barSize = isMobile ? 11 : 10;

  return (
    <section className="chart-card">
      <div className="chart-title">{title}</div>

      <div className="chart-wrap" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{
              top: 10,
              right: isMobile ? 45 : 70,
              left: isMobile ? 0 : 7,
              bottom: 36
            }}
            barCategoryGap={isMobile ? "10%" : "11%"}
            className="metric-chart"
          >
            <CartesianGrid
              stroke="#d8d8d8"
              horizontal={false}
            />

            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickFormatter={formatRate}
              tick={{
                fontSize: tickFont,
                fill: "#111"
              }}
              axisLine={{ stroke: "#bfbfbf" }}
              tickLine={{ stroke: "#bfbfbf" }}
              label={{
                value: xLabel,
                position: "insideBottomRight",
                offset: -24,
                fill: "#111",
                fontSize: tickFont
              }}
            />

            <YAxis
              type="category"
              dataKey="name"
              interval={0}
              width={axisWidth}
              tickFormatter={(name) =>
                chartName(name, isMobile ? 16 : 23)
              }
              tick={{
                fontSize: tickFont,
                fill: "#111",
                fontWeight: 600,
                dominantBaseline: "middle"
              }}
              axisLine={{ stroke: "#bfbfbf" }}
              tickLine={false}
              label={
                isMobile
                  ? undefined
                  : {
                      value: "BRMS",
                      angle: -90,
                      position: "insideLeft",
                      fill: "#111",
                      fontSize: 11,
                      fontWeight: 700,
                      offset: -10
                    }
              }
            />

            <Tooltip
              formatter={(value) => [
                formatRate(value),
                xLabel
              ]}
              contentStyle={{
                background: "#fff",
                border: "1px solid #c8c8c8",
                borderRadius: 0,
                color: "#111",
                fontSize: 12
              }}
            />

            <Bar
              dataKey={rateKey}
              fill="#4285f4"
              radius={[0, 2, 2, 0]}
              barSize={barSize}
            >
              <LabelList
                dataKey={rateKey}
                position="right"
                formatter={formatRate}
                style={{
                  fill: "#111",
                  fontSize: tickFont,
                  fontWeight: 600
                }}
              />

              {data.map((entry, index) => (
                <Cell
                  key={`${entry.name}-${index}`}
                  fill="#4285f4"
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}