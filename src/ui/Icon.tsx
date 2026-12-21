const PATHS = {
  next: 'M15 5L8 12L15 19',
  back: 'M9 5L16 12L9 19',
  camera: 'M4 8H7.5L9 5.5H15L16.5 8H20V19H4ZM12 16.5A3.2 3.2 0 1 0 12 10.1A3.2 3.2 0 1 0 12 16.5Z',
  picture: 'M4 5H20V19H4ZM4 16L9 11L13 15L16 12L20 16M15.5 9V9.01',
  undo: 'M5 12A7 7 0 1 0 7.5 6.6M7 3V7.2H11.2',
  again: 'M19 12A7 7 0 1 1 16.5 6.6M17 3V7.2H12.8',
  sound: 'M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5ZM15.5 9A4 4 0 0 1 15.5 15M18 6.5A8 8 0 0 1 18 17.5',
  mute: 'M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5ZM16 9.5L21 14.5M21 9.5L16 14.5',
  flip: 'M12 4V20M9 7L3.5 17H9ZM15 7L20.5 17H15Z',
  trash: 'M5 7H19M9.5 7V4.5H14.5V7M7 7L8 20H16L17 7M10.5 11V16M13.5 11V16',
  up: 'M12 4L4 9L12 14L20 9ZM4 14L12 19L20 14',
  down: 'M12 20L4 15L12 10L20 15ZM4 10L12 5L20 10',
  plus: 'M12 5V19M5 12H19',
  pencil: 'M4 20L5 15.5L16 4.5L19.5 8L8.5 19ZM13.5 7L17 10.5',
  check: 'M5 12.5L10 17.5L19.5 7',
  star: 'M12 3.8L14.5 9.2L20.3 9.9L16 13.9L17.2 19.7L12 16.8L6.8 19.7L8 13.9L3.7 9.9L9.5 9.2Z',
  book: 'M12 6.5C9.5 4.8 6.5 4.6 4 5.2V18.2C6.5 17.6 9.5 17.8 12 19.5C14.5 17.8 17.5 17.6 20 18.2V5.2C17.5 4.6 14.5 4.8 12 6.5ZM12 6.5V19.5',
  eraser: 'M8 19L3.5 14.5L13 5L20 12L13 19ZM8.5 9.5L15.5 16.5M8 19H20',
  brush: 'M20 4L11 13M8.5 12.5C11 12.5 12 14.5 11 16.8C10 19.2 7 20 4 19.5C5.5 18.5 5 17 5.3 15.2C5.6 13.6 7 12.5 8.5 12.5Z',
  play: 'M7 4.5L19 12L7 19.5Z',
  move: 'M5 4H13V13H5ZM11 16V20H19V11H16',
  wand: 'M5 19L15 9M17.5 3.5V7.5M15.5 5.5H19.5M19 11V14M17.5 12.5H20.5M10 4V7M8.5 5.5H11.5',
  close: 'M6 6L18 18M18 6L6 18',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ n }: { n: IconName }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d={PATHS[n]} />
    </svg>
  );
}
