import {useState} from "react";
import {Link, NavLink} from "react-router-dom";
import LogoLetter from "../assets/Logo-Letter-1_White_100.png";
import {useAuth} from "../context/AuthContext";
import {WorkspaceSwitcher} from "./WorkspaceSwitcher";
import {UserMenu} from "./UserMenu";
import {useWorkspaces} from "../context/WorkspaceContext";
import {workspacePath} from "../hooks/useWorkspaceNavigate";

// Categories, Attributes, Vendors and Files are left out of the menu on
// purpose. Their pages and routes still exist and are reached by direct link.
const NAV_ITEMS = [
    {to: "/assets", label: "Assets"},
    {to: "/manufacturers", label: "Manufacturers"},
    {to: "/projects", label: "Projects"},
];

const desktopLinkClass = ({isActive}: { isActive: boolean }) =>
    `text-sm font-medium ${
        isActive
            ? "text-slate-900 dark:text-white"
            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
    }`;

export function Header() {
    const {user} = useAuth();
    const {current} = useWorkspaces();
    const [isOpen, setIsOpen] = useState(false);

    // Content links point into the active workspace. Before one is known they
    // fall back to the bare path, which WorkspaceRedirect resolves.
    const href = (to: string) => (current ? workspacePath(current.slug, to) : to);

    const toggleMenu = () => setIsOpen((prev) => !prev);
    const closeMenu = () => setIsOpen(false);

    return (
        <header className="w-full">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 py-1 px-0">
                {/* Logo + workspace */}
                <div className="flex min-w-0 items-center gap-2">
                    <Link to="/" onClick={closeMenu} aria-label="Ephany home" className="shrink-0">
                        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-purple-ephany dark:bg-slate-900">
                            <img src={LogoLetter} alt="Ephany logo" className="h-6 w-6 object-contain"/>
                        </span>
                    </Link>
                    {user && <WorkspaceSwitcher onNavigate={closeMenu}/>}
                </div>

                <div className="flex items-center gap-4">
                    {/* Desktop nav */}
                    <nav className="hidden gap-6 sm:flex">
                        {NAV_ITEMS.map((item) => (
                            <NavLink key={item.to} to={href(item.to)} onClick={closeMenu} className={desktopLinkClass}>
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    {user && (
                        <div className="sm:border-l sm:border-slate-200 sm:pl-4 sm:dark:border-slate-700">
                            <UserMenu onNavigate={closeMenu}/>
                        </div>
                    )}

                    {/* Mobile hamburger */}
                    <button
                        type="button"
                        className="rounded-md p-2 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 sm:hidden"
                        aria-label="Toggle navigation"
                        aria-expanded={isOpen}
                        onClick={toggleMenu}
                    >
                        ☰
                    </button>
                </div>
            </div>

            {/* Mobile dropdown */}
            {isOpen && (
                <div className="space-y-3 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800 sm:hidden">
                    {NAV_ITEMS.map((item) => (
                        <NavLink
                            key={item.to}
                            to={href(item.to)}
                            onClick={closeMenu}
                            className="block text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </div>
            )}
        </header>
    );
}
