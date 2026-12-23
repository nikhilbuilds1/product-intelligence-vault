import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAppMode } from '@/app/app-mode'
import { useDocumentTitle } from '@/lib/use-document-title'

export function LoginPage() {
  const mode = useAppMode()
  useDocumentTitle('Sign in')
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-8 shadow-xs">
        <div className="space-y-2 text-center">
          <h1 className="text-xl font-semibold tracking-tight">Product Intelligence Vault</h1>
          <p className="text-sm text-muted-foreground">
            {mode === 'demo'
              ? 'Explore the demo with fictional sample products and documents.'
              : 'Sign in to your personal vault.'}
          </p>
        </div>
        <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
          Sign-in (Google{mode === 'demo' ? ' and anonymous demo accounts' : ''}) arrives in
          milestone M4.
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/">Continue to the app shell</Link>
        </Button>
      </div>
    </main>
  )
}
