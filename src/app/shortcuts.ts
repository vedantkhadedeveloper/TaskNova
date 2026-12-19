/** Keyboard shortcuts for jumping between views: "g" then a letter. */
export const GO_SHORTCUTS = {
  t: { path: '/today', label: 'Today' },
  i: { path: '/inbox', label: 'Inbox' },
  u: { path: '/upcoming', label: 'Upcoming' },
  b: { path: '/board', label: 'Board' },
  f: { path: '/focus', label: 'Focus' },
  a: { path: '/assistant', label: 'Ask Nova' },
  n: { path: '/insights', label: 'Insights' },
  c: { path: '/completed', label: 'Completed' },
  s: { path: '/settings', label: 'Settings' },
} as const;
