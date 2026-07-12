import { NavLink } from 'react-router-dom';

const links = [
  { to: '/', label: 'Scan', icon: '📷' },
  { to: '/players', label: 'Players', icon: '💰' },
  { to: '/properties', label: 'Board', icon: '🏠' },
  { to: '/wheel', label: 'Parking', icon: '🎡' },
  { to: '/setup', label: 'Setup', icon: '⚙️' },
];

export function Nav() {
  return (
    <nav className="no-print sticky bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {links.map((link) => (
          <li key={link.to} className="flex-1">
            <NavLink
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${
                  isActive ? 'text-emerald-700' : 'text-neutral-500'
                }`
              }
            >
              <span className="text-lg leading-none">{link.icon}</span>
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
