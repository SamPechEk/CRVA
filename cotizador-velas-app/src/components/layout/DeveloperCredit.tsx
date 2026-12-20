import { Github } from "lucide-react";
export function DeveloperCredit() {
  return (
    <footer className="developer-credit print:hidden">
      <a
        href="https://github.com/SamPechEk"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Github size={14} aria-hidden="true" /> Desarrollado por SamPechEk
      </a>
    </footer>
  );
}
