import type { PreviewableScreen } from './types';

const screens: {
  id: PreviewableScreen;
  number: string;
  title: string;
  description: string;
  eyebrow: string;
}[] = [
  {
    id: 'new',
    number: '01',
    title: 'New session',
    description: 'Configure a round, add practice notes, and start recording.',
    eyebrow: 'Session setup',
  },
  {
    id: 'session',
    number: '02',
    title: 'Active training session',
    description: 'Record arrows, review the current end, and save scores.',
    eyebrow: 'Live scoring',
  },
  {
    id: 'history',
    number: '03',
    title: 'Past sessions',
    description: 'Browse saved sessions, scores, and round details.',
    eyebrow: 'Session history',
  },
  {
    id: 'analysis',
    number: '04',
    title: 'Shot analysis',
    description: 'Review score distribution, grouping, and coaching insights.',
    eyebrow: 'Shot analysis',
  },
  {
    id: 'login',
    number: '05',
    title: 'Demo login',
    description: 'Return to the demo entry screen. No account is required.',
    eyebrow: 'Entry screen',
  },
];

type ScreensDirectoryProps = {
  onOpenScreen: (screen: PreviewableScreen) => void;
};

export default function ScreensDirectory({ onOpenScreen }: ScreensDirectoryProps) {
  return (
    <section className="screens-directory" aria-label="All application screens">
      <div className="screens-directory-heading">
        <div>
          <p className="eyebrow">Screen directory</p>
          <h2>Explore the workspace</h2>
          <p className="page-description">Open any screen in the app. Your session data stays connected as you move between views.</p>
        </div>
        <span className="screen-count">05 screens</span>
      </div>
      <div className="screen-card-grid">
        {screens.map((screen) => (
          <button key={screen.id} className="screen-directory-card" onClick={() => onOpenScreen(screen.id)}>
            <span className="screen-card-topline">
              <span className="screen-card-number">{screen.number}</span>
              <span className="screen-card-arrow" aria-hidden="true">↗</span>
            </span>
            <span className="screen-card-eyebrow">{screen.eyebrow}</span>
            <strong>{screen.title}</strong>
            <span className="screen-card-description">{screen.description}</span>
            <span className="screen-card-open">Open screen <span aria-hidden="true">→</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}
