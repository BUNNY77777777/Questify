import type { ReactNode, SVGProps } from "react";

interface IconProps extends SVGProps<SVGSVGElement> {
  className?: string;
}

function createIcon(children: ReactNode) {
  return function Icon({ className, ...rest }: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
        {...rest}
      >
        {children}
      </svg>
    );
  };
}

/* Navigation */
export const IconHome = createIcon(
  <>
    <path d="M4 11l8-6.5 8 6.5" />
    <path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9" />
  </>
);

export const IconClipboardCheck = createIcon(
  <>
    <rect x="6" y="4" width="12" height="16" rx="2" />
    <path d="M9.5 4v-.2A1.3 1.3 0 0 1 10.8 2.5h2.4a1.3 1.3 0 0 1 1.3 1.3V4" />
    <path d="m9.6 13 1.8 1.8L15 11" />
  </>
);

export const IconTrophy = createIcon(
  <>
    <path d="M8 4h8v4.5a4 4 0 0 1-8 0V4Z" />
    <path d="M8 5H5.4a2.3 2.3 0 0 0 2.4 4.5" />
    <path d="M16 5h2.6a2.3 2.3 0 0 1-2.4 4.5" />
    <path d="M12 12.5V16" />
    <path d="M9.5 16h5" />
    <path d="M9 20h6" />
  </>
);

export const IconCalendar = createIcon(
  <>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 9.5h16" />
    <path d="M8 3v4M16 3v4" />
  </>
);

export const IconRefresh = createIcon(
  <>
    <path d="M20 11a8 8 0 0 0-13.7-4.6L4 8.5" />
    <path d="M4 4v4.5h4.5" />
    <path d="M4 13a8 8 0 0 0 13.7 4.6L20 15.5" />
    <path d="M20 20v-4.5h-4.5" />
  </>
);

export const IconBarChart = createIcon(
  <>
    <path d="M5 20v-8" />
    <path d="M12 20V4" />
    <path d="M19 20v-5" />
  </>
);

export const IconGift = createIcon(
  <>
    <rect x="4" y="10" width="16" height="10.5" rx="1.5" />
    <path d="M3 10h18" />
    <path d="M12 10v10.5" />
    <path d="M12 10c0-3.5-1.5-5.5-3.5-5.5a2.25 2.25 0 0 0 0 4.5H12Z" />
    <path d="M12 10c0-3.5 1.5-5.5 3.5-5.5a2.25 2.25 0 0 1 0 4.5H12Z" />
  </>
);

export const IconUser = createIcon(
  <>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </>
);

export const IconSettings = createIcon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  </>
);

/* Top bar + accents */
export const IconBell = createIcon(
  <>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </>
);

export const IconChevronRight = createIcon(<path d="m9 6 6 6-6 6" />);
export const IconChevronDown = createIcon(<path d="m6 9 6 6 6-6" />);

export const IconCrown = createIcon(
  <path d="M3.5 8 8 12l4-6.5 4 6.5 4.5-4-1.7 10.5H5.2L3.5 8Z" />
);

export const IconSparkles = createIcon(
  <>
    <path d="M12 3.5l1.7 4.3 4.3 1.7-4.3 1.7L12 15.5l-1.7-4.3L6 9.5l4.3-1.7L12 3.5Z" />
    <path d="M18.5 14l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
  </>
);

/* Stats + content */
export const IconStar = createIcon(
  <path d="M12 3.6l2.6 5.27 5.82.85-4.21 4.1.99 5.79L12 16.87l-5.2 2.73.99-5.79-4.21-4.1 5.82-.85L12 3.6Z" />
);

export const IconBolt = createIcon(<path d="M13 2 4 13.5h6.5L11 22l9-11.5h-6.5L13 2Z" />);

export const IconFlame = createIcon(
  <path d="M12 2c1.8 3.8 5.5 5.5 5.5 9.8A5.5 5.5 0 0 1 6.5 12c0-2 1-3.4 2-4.4.1 1.4.8 2.4 1.9 2.8C10.2 7.6 10.8 4.8 12 2Z" />
);

export const IconMedal = createIcon(
  <>
    <circle cx="12" cy="15" r="5" />
    <path d="M8.8 2.5 11 8M15.2 2.5 13 8" />
  </>
);

export const IconBrain = createIcon(
  <>
    <path d="M12 6a3 3 0 0 0-5.8-.8A3 3 0 0 0 4 8.5a3 3 0 0 0 .5 4.5A3 3 0 0 0 7 18a3 3 0 0 0 5 1.5" />
    <path d="M12 6a3 3 0 0 1 5.8-.8A3 3 0 0 1 20 8.5a3 3 0 0 1-.5 4.5A3 3 0 0 1 17 18a3 3 0 0 1-5 1.5" />
    <path d="M12 6v13.5" />
  </>
);

export const IconPuzzle = createIcon(
  <path d="M9.5 4.5a2 2 0 1 1 4 0V6h2.5a1 1 0 0 1 1 1v2.5h1.5a2 2 0 1 1 0 4H17V16a1 1 0 0 1-1 1h-2.5v-1.5a2 2 0 1 0-4 0V17H7a1 1 0 0 1-1-1v-2.5H4.5a2 2 0 1 1 0-4H6V7a1 1 0 0 1 1-1h2.5V4.5Z" />
);

export const IconTimer = createIcon(
  <>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5V9.5" />
    <path d="M9.5 2.5h5" />
    <path d="M12 2.5v3.5" />
  </>
);

export const IconUsers = createIcon(
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <path d="M16 5.6a3 3 0 0 1 0 5.6" />
    <path d="M17.5 13.6A5.5 5.5 0 0 1 20.5 19" />
  </>
);

export const IconClock = createIcon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>
);

export const IconTrendingUp = createIcon(
  <>
    <path d="M4 16.5 10 10.5l3.2 3.2L20 7" />
    <path d="M15 7h5v5" />
  </>
);

export const IconGem = createIcon(
  <>
    <path d="M6 3.5h12l3 5.5-9 12L3 9l3-5.5Z" />
    <path d="M3 9h18" />
    <path d="m9 3.5 3 5.5 3-5.5" />
  </>
);

export const IconCheck = createIcon(<path d="m5 12.5 4.5 4.5L19 6.5" />);

export const IconSearch = createIcon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </>
);

export const IconCopy = createIcon(
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-6A3.5 3.5 0 0 0 3 6.5v6A2.5 2.5 0 0 0 5.5 15" />
  </>
);

export const IconLock = createIcon(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>
);

export const IconShield = createIcon(
  <path d="M12 3 4.5 6v6c0 4.6 3.1 8 7.5 9 4.4-1 7.5-4.4 7.5-9V6L12 3Z" />
);
