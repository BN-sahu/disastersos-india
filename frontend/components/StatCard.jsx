export default function StatCard({ icon: Icon, label, value, accent = 'text-amber-signal' }) {
  return (
    <div className="rounded-lg border border-ink-border bg-ink-surface p-4">
      <div className="flex items-center gap-2 text-fog text-sm font-body">
        {Icon && <Icon size={16} />}
        <span>{label}</span>
      </div>
      <div className={`mt-2 font-display text-3xl tracking-wide ${accent}`}>{value}</div>
    </div>
  );
}
