export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-400">
            Quick overview of your students, workouts and diet plans.
          </p>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStat
          label="Total students"
          value="—"
          helper="Connect metrics from Supabase later."
        />
        <DashboardStat label="Active workouts" value="—" helper="Based on recent workout plans." />
        <DashboardStat label="Diet plans" value="—" helper="Track custom diet templates." />
        <DashboardStat label="Weekly sessions" value="—" helper="Aggregate from your schedule." />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-100">Getting started</h2>
          <p className="text-sm text-slate-400">
            Use the sidebar to add students, create workouts and define diet plans. This dashboard
            will evolve as you plug in more data.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <HintCard title="Add students" description="Register new clients and basic details." />
            <HintCard
              title="Create workouts"
              description="Build structured sessions with exercises."
            />
            <HintCard
              title="Plan diets"
              description="Organize meal plans to support training."
            />
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <h2 className="text-sm font-semibold text-slate-100">Today&apos;s focus</h2>
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Review upcoming sessions and confirm student attendance.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400" />
              <span>Update at least one workout and one diet plan.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>Check in with new students added this week.</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}

type DashboardStatProps = {
  label: string;
  value: string;
  helper?: string;
};

function DashboardStat({ label, value, helper }: DashboardStatProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-50">{value}</p>
      {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
    </div>
  );
}

type HintCardProps = {
  title: string;
  description: string;
};

function HintCard({ title, description }: HintCardProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
      <p className="text-xs font-semibold text-slate-100">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

