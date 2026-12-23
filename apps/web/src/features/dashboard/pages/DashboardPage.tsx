import { Package } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

export function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description="Your products, warranties and documents that need attention."
      />
      <EmptyState
        icon={Package}
        title="No products yet"
        description="Once you add products and their documents, upcoming warranty expiries and documents waiting for review will appear here."
        action={
          <Button asChild variant="outline">
            <Link to="/products">Go to products</Link>
          </Button>
        }
      />
    </div>
  )
}
