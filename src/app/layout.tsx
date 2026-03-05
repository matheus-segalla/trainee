import type { ReactNode } from 'react';
import Link from 'next/link';

type RootLayoutProps = {
  children: ReactNode;
};

const navigation = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Students', href: '/students' },
  { name: 'Workouts', href: '/workouts' },
  { name: 'Diets', href: '/diets' },
];

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

export const metadata = {
  title: 'Gym Trainer Dashboard',
  description: 'Manage students, workouts and diets in one place.',
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        <div className="flex min-h-screen">
          <aside className="hidden w-64 flex-col border-r border-slate-800 bg-slate-950/80 px-4 py-6 md:flex">
            <div className="mb-8 flex items-center gap-3 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-sm font-semibold text-indigo-400">
                GT
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight">Gym Trainer</p>
                <p className="text-xs text-slate-400">Trainer dashboard</p>
              </div>
            </div>

            <nav className="space-y-1 text-sm">
              {navigation.map((item) => (
                <NavLink key={item.href} href={item.href}>
                  {item.name}
                </NavLink>
              ))}
            </nav>

            <div className="mt-auto pt-6">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-3">
                <p className="text-xs font-medium text-slate-200">Daily tip</p>
                <p className="mt-1 text-xs text-slate-400">
                  Keep workouts consistent and track your students&apos; progress every week.
                </p>
              </div>
            </div>
          </aside>

          <main className="flex-1">
            <div className="border-b border-slate-800 bg-slate-950/80 px-4 py-3 md:hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-semibold text-indigo-400">
                    GT
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Gym Trainer</p>
                    <p className="text-[11px] text-slate-400">Dashboard</p>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex gap-2 overflow-x-auto text-xs">
                {navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="whitespace-nowrap rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-slate-200 hover:border-indigo-500 hover:text-indigo-300"
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="px-4 py-6 md:px-8 md:py-8">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}

type NavLinkProps = {
  href: string;
  children: ReactNode;
};

function NavLink({ href, children }: NavLinkProps) {
  return (
    <Link
      href={href}
      className={classNames(
        'group flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white'
      )}
    >
      <span
        className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/70 text-[11px] text-slate-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300"
        aria-hidden="true"
      >
        {children?.toString().charAt(0)}
      </span>
      <span>{children}</span>
    </Link>
  );
}

