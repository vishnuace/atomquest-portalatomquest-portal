import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { logout } from '../login/actions';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Target, Bell, Search, LogOut } from 'lucide-react';
import { initials } from './ui-bits';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();

  const roleTitle: Record<string, string> = {
    employee: 'Employee',
    manager: 'Manager',
    admin: 'Administrator',
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-6">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 shadow-sm shadow-violet-600/30">
              <Target className="h-5 w-5 text-white" strokeWidth={2.5} />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-tight">AtomQuest</div>
              <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Goal Portal</div>
            </div>
          </div>

          <div className="hidden md:flex flex-1 items-center gap-2 max-w-md">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                placeholder="Search goals, people, cycles..."
                className="h-9 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button className="relative grid h-9 w-9 place-items-center rounded-lg border border-border bg-white text-muted-foreground hover:text-foreground">
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
            </button>
            {profile && (
              <div className="flex items-center gap-2.5 rounded-lg border border-border bg-white px-2.5 py-1.5">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-gradient-to-br from-violet-500 to-indigo-600 text-[11px] font-medium text-white">
                    {initials(profile.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block leading-tight pr-1">
                  <div className="text-[13px] font-medium">{profile.full_name}</div>
                  <div className="text-[11px] text-muted-foreground">{roleTitle[profile.role] || profile.role}</div>
                </div>
              </div>
            )}
            <form action={logout}>
              <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-6">{children}</main>

      <footer className="mx-auto max-w-[1400px] px-6 py-10 text-xs text-muted-foreground">
        AtomQuest Goal Portal
      </footer>
    </div>
  );
}