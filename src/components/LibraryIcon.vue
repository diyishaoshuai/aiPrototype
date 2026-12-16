<script setup>
defineProps({ name: String })
const icons = {
  back: 'M19 12H5m7-7-7 7 7 7',
  zoomIn: 'M5 12h14M12 5v14',
  zoomOut: 'M5 12h14',
  fit: 'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M8 9h8v6H8Z',
  expand: 'M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5',
  exit: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  restart: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
  guide: 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14',
  share: 'M8 12a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Zm13-6.5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Zm0 13a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0ZM8 11l8-4.5M8 13l8 4.5',
  collection: 'M4 5.5 12 2l8 3.5L12 9 4 5.5ZM4 11l8 3.5 8-3.5M4 16.5l8 3.5 8-3.5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3.5 2',
  star: 'm12 2.9 2.85 5.87 6.52.94-4.73 4.57 1.12 6.46L12 17.69l-5.76 3.05 1.12-6.46-4.73-4.57 6.52-.94Z',
  archive: 'M3 4h18v4H3zM5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8m-9 4h4',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  list: 'M4 5.5h.8M9 5.5h11M4 12h.8M9 12h11M4 18.5h.8M9 18.5h11',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5L21 21',
  close: 'M6 6l12 12M6 18 18 6',
  sort: 'M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4',
  down: 'm6 9 6 6 6-6',
  check: 'm5 12 4.5 4.5L19 7',
  pc: 'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM12 16v4m-4 0h8',
  mobile: 'M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2ZM11 18.2h2',
  web: 'M4 4h16a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 4 4Zm-1 5h18M6 6.6h.2M9 6.6h.2',
  doc: 'M6 2.5h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1ZM14 3v5h5M9 12h6M9 16h5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  external: 'M13 4h7v7M20 4 10 14M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4',
  link: 'm10 14 4-4m-6 1-2 2a4 4 0 0 0 5.7 5.7l2.3-2.3M16 13l2.3-2.3a4 4 0 1 0-5.7-5.7L10 7.6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM13 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z',
  panel: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 4v16'
}
</script>

<template>
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" stroke="currentColor"
       :stroke-width="name === 'more' ? 3.5 : 1.8" stroke-linecap="round" stroke-linejoin="round">
    <path :d="icons[name]" />
  </svg>
</template>
