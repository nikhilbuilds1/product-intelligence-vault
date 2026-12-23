import { FileText, FlaskConical } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { useAppMode } from '@/app/app-mode'

export function DocumentsPage() {
  const mode = useAppMode()
  return (
    <div className="space-y-8">
      <PageHeader
        title="Documents"
        description="Invoices, warranty cards, manuals and service reports, with the original files always kept."
        actions={
          // The sandbox isn't in the mobile bottom bar, so it's linked from here.
          // `__DEMO_BUILD__` strips the link from personal bundles.
          __DEMO_BUILD__ && mode === 'demo' ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/sandbox">
                <FlaskConical aria-hidden="true" />
                AI Sandbox
              </Link>
            </Button>
          ) : null
        }
      />
      <EmptyState
        icon={FileText}
        title="No documents yet"
        description="Upload PDFs or photos of your product documents. They will be stored privately and can be searched and downloaded at any time."
      />
    </div>
  )
}
