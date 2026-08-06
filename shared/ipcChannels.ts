export const IPC = {
  // categories
  CATEGORIES_LIST: 'categories:list',
  CATEGORIES_CREATE: 'categories:create',
  CATEGORIES_UPDATE: 'categories:update',
  CATEGORIES_DELETE: 'categories:delete',

  // sessions
  SESSIONS_LIST_BY_DAY: 'sessions:listByDay',
  SESSIONS_LIST_BY_RANGE: 'sessions:listByRange',
  SESSIONS_UPDATE: 'sessions:update',
  SESSIONS_DELETE: 'sessions:delete',
  SESSIONS_CREATE_MANUAL: 'sessions:createManual',

  // summaries
  SUMMARY_RANGE: 'summary:range',

  // timer
  TIMER_START: 'timer:start',
  TIMER_PAUSE: 'timer:pause',
  TIMER_RESUME: 'timer:resume',
  TIMER_STOP: 'timer:stop',
  TIMER_DISCARD: 'timer:discard',
  TIMER_GET_STATE: 'timer:getState',
  TIMER_UPDATE_EVENT: 'timer:update',
  TIMER_FINISHED_EVENT: 'timer:finished',

  // windows
  OPEN_DASHBOARD: 'window:openDashboard',
  CLOSE_POPOVER: 'window:closePopover'
} as const
