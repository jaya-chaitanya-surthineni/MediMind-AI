import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/** Line chart of one parameter over time with the report's own reference range shaded. */
export default function TrendChart({ series, height = 260 }) {
  const data = series.points.map((p) => ({ date: p.date, value: p.value }))
  const values = data.map((d) => d.value)
  const top = Math.max(...values, series.refHigh ?? 0, series.refLow ?? 0) * 1.15
  const hasRange = series.refLow != null || series.refHigh != null
  return (
    <div style={{ height }} aria-label={`Chart of ${series.name} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} domain={[0, 'auto']} unit={series.unit ? ` ${series.unit}` : ''} width={series.unit ? 70 : 40} />
          <Tooltip formatter={(v) => [`${v} ${series.unit || ''}`, series.name]} />
          {hasRange && (
            <ReferenceArea y1={series.refLow ?? 0} y2={series.refHigh ?? top} fill="#14b8a6" fillOpacity={0.12} ifOverflow="extendDomain" />
          )}
          <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
