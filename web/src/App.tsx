import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from './app/app-shell'
import { EmptyScreen } from './app/empty-screen'
import { Providers } from './app/providers'
import { PantryScreen } from './features/pantry/pantry-screen'

/** Routes of docs/03 §4 that exist so far. */
export function App() {
  return (
    <Providers>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="today" element={<EmptyScreen title="Today" />} />
            <Route path="pantry/:id?" element={<PantryScreen />} />
            <Route path="list" element={<EmptyScreen title="List" />} />
            <Route path="insights" element={<EmptyScreen title="Insights" />} />
            <Route path="settings" element={<EmptyScreen title="Settings" />} />
          </Route>
          {/* Outside the shell: it keeps the previous screen mounted while it
              fades out, where a redirect would run again. */}
          <Route index element={<Navigate to="/today" replace />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </BrowserRouter>
    </Providers>
  )
}
