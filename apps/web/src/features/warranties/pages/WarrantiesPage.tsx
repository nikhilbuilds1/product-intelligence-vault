import { ShieldCheck } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function WarrantiesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Warranties"
        description="Active, expiring and expired coverage across all your products."
      />
      <EmptyState
        icon={ShieldCheck}
        title="No warranties tracked"
        description="Manufacturer, extended, component and accidental-damage warranties, and AMCs, will appear here with their coverage periods."
      />
    </div>
  )
}
