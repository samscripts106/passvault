
import { Link, NavLink } from 'react-router-dom'

const Navbar = () => {
  const githubLink = 'https://github.com/samscripts106/passvault'

  const githubIcon = (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-6 h-6"
      aria-hidden="true"
    >
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.65-1.24-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.67 2.32 3.7 1.77.1-.71.39-1.2.7-1.48-2.47-.28-5.06-1.24-5.06-5.5 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.04-1.14 3.04-1.14.61 1.53.23 2.67.12 2.95.71.78 1.14 1.77 1.14 2.99 0 4.27-2.6 5.21-5.08 5.49.4.35.75 1.02.75 2.06V22c0 .29.2.63.77.52A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  )

  const githubButton = (
    <a
      href={githubLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View PassVault source code on GitHub"
      title="View source code"
      className="text-gray-300 opacity-75 hover:opacity-100 hover:text-white transition-all duration-200"
    >
      {githubIcon}
    </a>
  )

  return (
    <nav className="border-b border-white/20 bg-[#0B1020] px-4 sm:px-6 py-3 shadow-[0_4px_25px_rgba(99,62,238,0.3)]">

      <div className="flex items-center justify-between">

        {/* Logo */}
        <Link to="/vault" className="flex items-center gap-2">
          <img
            src="/icons/logo.svg"
            alt="PassVault logo"
            className="w-9 h-9 sm:w-12 sm:h-12 object-contain"
          />
          <div className="font-bold text-gray-300 text-2xl sm:text-3xl">
            PassVault
          </div>
        </Link>

        {/* Desktop navigation */}
        <ul className="hidden sm:flex items-center gap-6 text-gray-300">
          <li>
            <NavLink
              to="/vault"
              className={({ isActive }) =>
                `transition-colors ${isActive ? 'text-purple-400 font-semibold' : 'text-gray-300 hover:text-white'}`
              }
            >
              Vault
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `transition-colors ${isActive ? 'text-purple-400 font-semibold' : 'text-gray-300 hover:text-white'}`
              }
            >
              Settings
            </NavLink>
          </li>

          <li className="flex items-center">
            {githubButton}
          </li>

          <li>
            <NavLink
              to="/profile"
              aria-label="My profile"
              className={({ isActive }) =>
                `transition-opacity ${isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`
              }
            >
              <img
                src="/icons/profile.svg"
                alt="Profile"
                className="w-7 h-7"
              />
            </NavLink>
          </li>
        </ul>

        {/* Mobile profile and GitHub */}
        <div className="sm:hidden flex items-center gap-5">
          {githubButton}

          <NavLink
            to="/profile"
            aria-label="My profile"
            className={({ isActive }) =>
              `transition-opacity ${isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`
            }
          >
            <img
              src="/icons/profile.svg"
              alt="Profile"
              className="w-7 h-7"
            />
          </NavLink>
        </div>

      </div>

      {/* Mobile navigation */}
      <div className="sm:hidden flex items-center justify-center gap-10 mt-3 pt-3 border-t border-white/10 text-gray-300">
        <NavLink
          to="/vault"
          className={({ isActive }) =>
            `transition-colors ${isActive ? 'text-purple-400 font-semibold' : 'text-gray-300 hover:text-white'}`
          }
        >
          Vault
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `transition-colors ${isActive ? 'text-purple-400 font-semibold' : 'text-gray-300 hover:text-white'}`
          }
        >
          Settings
        </NavLink>
      </div>

    </nav>
  )
}

export default Navbar
