import { FlaskConical, TriangleAlert } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function SandboxPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Sandbox"
        description="Try live AI document analysis on fictional documents."
      />
      <div
        role="note"
        className="flex gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm"
      >
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
        <p className="text-pretty">
          <strong className="font-medium">Do not upload personal or confidential documents.</strong>{' '}
          Files here are sent to Google&apos;s free Gemini API, where Google may store them and
          humans may review them. Use the provided sample files or a document you created yourself.
          Sandbox files are deleted after 24 hours.
        </p>
      </div>
      <EmptyState
        icon={FlaskConical}
        title="Sandbox not open yet"
        description="Uploading and analysing sample documents with AI will be available here once document processing is built."
      />
    </div>
  )
}
