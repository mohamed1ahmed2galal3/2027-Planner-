export default function Bars({ title, rows, max }: { title: string; rows: [label: string, value: number, text: string, color: string][]; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map(r => r[1]));
  return <article className="panel chart"><h3>{title}</h3>{rows.map(([label, v, text, color]) => <div key={label} className="bar">
    <span>{label}</span><div><i style={{ width: Math.max(0, Math.min(100, v / top * 100)) + "%", background: color }} /></div><b>{text}</b></div>)}</article>;
}
