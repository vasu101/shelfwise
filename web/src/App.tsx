import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from './app/app-shell'
import { EmptyScreen } from './app/empty-screen'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/today" replace />} />
          <Route path="today" element={<EmptyScreen title="Today" />} />
          <Route path="pantry" element={<EmptyScreen title="Pantry" />} />
          <Route path="list" element={<EmptyScreen title="List" />} />
          <Route path="insights" element={<EmptyScreen title="Insights" />} />
          <Route path="settings" element={<EmptyScreen title="Settings" />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
