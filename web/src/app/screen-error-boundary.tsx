import { CircleAlert } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'

/**
 * Error state of a screen. Failures of the local database surface while rendering
 * (`useLiveQuery`, `useOpenDatabase`); without a boundary they would unmount the
 * whole app.
 */
export class ScreenErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert">
        <EmptyState
          Icon={CircleAlert}
          action={
            <Button
              className="h-11 rounded-md px-5"
              onClick={() => window.location.reload()}
            >
              Reload
            </Button>
          }
          body="Shelfwise couldn’t read the data on this device."
          title="This screen didn’t load"
        />
      </div>
    )
  }
}
