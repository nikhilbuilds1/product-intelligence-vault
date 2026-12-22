import { Package } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function ProductsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Products"
        description="Everything you own, with its documents and warranties."
      />
      <EmptyState
        icon={Package}
        title="No products yet"
        description="Add a product manually or create one from a purchase invoice. Brand, model, serial number and purchase details will be shown here."
      />
    </div>
  )
}
