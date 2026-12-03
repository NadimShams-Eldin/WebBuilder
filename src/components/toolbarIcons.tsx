import type { ReactNode } from 'react'

/** The shared icon shell: one stroked svg at the toolbar's icon size. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function UndoIcon() {
  return (
    <Icon>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
    </Icon>
  )
}

export function RedoIcon() {
  return (
    <Icon>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9a5 5 0 0 0 0 10h4" />
    </Icon>
  )
}

export function DuplicateIcon() {
  return (
    <Icon>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
    </Icon>
  )
}

export function DeleteIcon() {
  return (
    <Icon>
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
    </Icon>
  )
}

export function ClearIcon() {
  return (
    <Icon>
      <path d="M4 20h16" />
      <path d="m7 16 9-9a2 2 0 0 1 3 3l-9 9H7z" />
    </Icon>
  )
}

export function GridIcon() {
  return (
    <Icon>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 10h16M4 15h16M10 4v16M15 4v16" />
    </Icon>
  )
}

export function PanelLeftIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </Icon>
  )
}

export function PanelRightIcon() {
  return (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </Icon>
  )
}

export function TimelineIcon() {
  return (
    <Icon>
      <path d="M3 7h18" />
      <path d="M6 12h6" />
      <circle cx="9" cy="12" r="1.6" />
      <path d="M3 17h10" />
    </Icon>
  )
}

export function PreviewIcon() {
  return (
    <Icon>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  )
}

export function MinusIcon() {
  return (
    <Icon>
      <path d="M5 12h14" />
    </Icon>
  )
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

export function LeftIcon() {
  return (
    <Icon>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  )
}

export function RightIcon() {
  return (
    <Icon>
      <path d="M9 5l7 7-7 7" />
    </Icon>
  )
}

export function ThemeIcon() {
  return (
    <Icon>
      <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8Z" />
    </Icon>
  )
}

export function LocaleIcon() {
  return (
    <Icon>
      <path d="M3 5h9" />
      <path d="M7.5 5V3" />
      <path d="M11 5c0 5-3.5 8-6.5 8" />
      <path d="M4 9.5c1.5 3 4 4.5 6 4.5" />
      <path d="M13 20l4-10 4 10" />
      <path d="M14.6 17h4.8" />
    </Icon>
  )
}
