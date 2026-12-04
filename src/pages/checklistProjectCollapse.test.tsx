// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { checklistDef, SECTIONS } from '../data/checklistMatrizInterior'

const itemsState = Object.fromEntries(checklistDef.map((d) => [d.id, { status: 'pending' }]))
const visit = { id: 'v1', status: 'en_curso', date: '2026-12-01' }
const visit2 = { id: 'v2', status: 'en_curso', date: '2026-12-02' }

vi.mock('../state/ChecklistContext', () => ({
  useProject: () => ({ data: { id: 'p1', name: 'Edificio A' }, loading: false, error: null }),
  useProjectChecklist: () => ({ itemsState, loading: false, error: null, generalChat: [], observations: '' }),
  useProjectVisits: () => ({ visits: [visit, visit2], loading: false }),
  useChecklist: () => ({ sync: { visitOps: () => ({ held: 0, pending: 0, failed: 0 }) } }),
}))
vi.mock('../lib/auth', () => ({
  useAuth: () => ({ auth: null }),
  useRoleReadOnly: () => false,
  VisitClosedProvider: ({ children }: { children: unknown }) => children,
}))
vi.mock('../lib/useOnline', () => ({ useOnline: () => true }))
vi.mock('../components/ChecklistDesktopRow', () => ({ default: ({ def }: { def: { id: string } }) => <div data-testid="row">{def.id}</div> }))
vi.mock('../components/ChatPanel', () => ({ default: () => null }))
vi.mock('../components/ChatSheet', () => ({ default: () => null }))
vi.mock('../components/RichTextEditor', () => ({ default: () => null }))
vi.mock('../components/VisitReport', () => ({ default: () => null }))
vi.mock('../components/SyncStatus', () => ({ SyncSlot: () => null }))
vi.mock('../utils/reportPdf', () => ({ downloadVisitReportPdf: vi.fn(), visitReportToPdfBase64: vi.fn() }))

import ChecklistProject, { resetSectionOverrides } from './ChecklistProject'

function Harness({ at }: { at: string }) {
  return (
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="/checklist/:projectId/:visitId" element={<ChecklistProject />} />
      </Routes>
    </MemoryRouter>
  )
}
const rows = () => screen.queryAllByTestId('row').length
const header = () => screen.getByRole('button', { name: new RegExp(SECTIONS[0]) })

beforeEach(resetSectionOverrides)
afterEach(cleanup)

describe('ChecklistProject section collapse', () => {
  it('keeps a collapsed section collapsed after leaving and re-entering the same visit', () => {
    const first = render(<Harness at="/checklist/p1/v1" />)
    expect(header().getAttribute('aria-expanded')).toBe('true')
    const before = rows()
    fireEvent.click(header())
    expect(header().getAttribute('aria-expanded')).toBe('false')
    expect(rows()).toBeLessThan(before)
    first.unmount() // navigating into an item unmounts the page
    render(<Harness at="/checklist/p1/v1" />)
    expect(header().getAttribute('aria-expanded')).toBe('false')
  })

  it('starts a different visit with the default state', () => {
    const first = render(<Harness at="/checklist/p1/v1" />)
    fireEvent.click(header())
    first.unmount()
    render(<Harness at="/checklist/p1/v2" />)
    expect(header().getAttribute('aria-expanded')).toBe('true')
  })
})
