import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { login } from './actions';
import { Target } from 'lucide-react';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-900 p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl" />
      </div>
      <Card className="w-full max-w-md relative z-10 shadow-2xl border-0">
        <CardHeader className="space-y-4 text-center pb-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mx-auto flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Target className="w-7 h-7 text-white" />
          </div>
          <div>
            <CardTitle className="text-2xl">AtomQuest Goal Portal</CardTitle>
            <p className="text-sm text-slate-500 mt-1">Sign in to continue</p>
          </div>
        </CardHeader>
        <CardContent>
          <form action={login} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required defaultValue="employee@demo.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required defaultValue="Demo@1234" />
            </div>
            {params.error && <p className="text-sm text-red-600">{params.error}</p>}
            <Button type="submit" className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg shadow-indigo-500/20">Sign In</Button>
          </form>
          <div className="mt-6 text-xs text-slate-600 space-y-1 border-t pt-4">
            <p className="font-medium text-slate-700">Demo accounts (password: Demo@1234):</p>
            <p>employee@demo.com</p>
            <p>manager@demo.com</p>
            <p>admin@demo.com</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}