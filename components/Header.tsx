import CategorySwitch from "./CategorySwitch";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg/75 backdrop-blur-md transition-colors duration-500">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-8">
        <a href="#top" className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="font-serif text-2xl leading-none">DG</span>
          <span className="hidden text-[11px] tracking-[0.2em] text-muted uppercase md:inline">Studio</span>
        </a>

        <CategorySwitch />

        <nav className="flex items-center gap-6 text-xs tracking-[0.14em] uppercase">
          <a href="#gallery" className="hidden text-muted transition-colors hover:text-fg lg:inline">
            Index
          </a>
          <a href="#contact" className="hidden text-muted transition-colors hover:text-fg lg:inline">
            Contact
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
