import { forwardRef, useImperativeHandle, useRef } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { CATEGORY_WEIGHTS } from "../lib/metrics";
import type { AnalysisResult } from "../types";

export interface RadarCardHandle {
  getSvg: () => SVGSVGElement | null;
}

export const RadarCard = forwardRef<RadarCardHandle, { result: AnalysisResult }>(
  function RadarCard({ result }, ref) {
    const wrapRef = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => ({
      getSvg: () => wrapRef.current?.querySelector("svg") ?? null,
    }));

    const data = result.categories.map((c) => ({
      category: c.label,
      score: c.score,
    }));

    return (
      <div className="rounded-lg border border-line bg-surface p-4 flex flex-col">
        <h3 className="text-ink font-semibold">Category scores</h3>
        <p className="text-xs text-muted mt-1">
          0–100 closeness of each group's measurements to its norm range.
        </p>
        <div ref={wrapRef} className="flex-1 min-h-[300px]">
          <ResponsiveContainer width="100%" height={320}>
            {/* Literal hex (not CSS vars): the SVG is serialized standalone
                for the PNG report, where custom properties don't resolve. */}
            <RadarChart data={data} outerRadius="72%">
              <PolarGrid stroke="#2c2c2a" />
              <PolarAngleAxis
                dataKey="category"
                tick={{ fill: "#c3c2b7", fontSize: 12 }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tickCount={5}
                tick={{ fill: "#898781", fontSize: 10 }}
                stroke="#383835"
                axisLine={false}
              />
              <Radar
                dataKey="score"
                stroke="#3987e5"
                strokeWidth={2}
                fill="#3987e5"
                fillOpacity={0.22}
                isAnimationActive={false}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 rounded-md border border-line p-3">
          <p className="text-sm text-ink font-semibold">
            Composite score: {result.overall}/100
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Weighted mean of the category scores:{" "}
            {result.categories
              .map(
                (c) =>
                  `${c.label} ${Math.round(CATEGORY_WEIGHTS[c.key] * 100)}%`
              )
              .join(" · ")}
            . It measures geometric closeness to population-average ranges —
            it is not an attractiveness rating, and no score here implies
            anything about worth.
          </p>
        </div>
      </div>
    );
  }
);
