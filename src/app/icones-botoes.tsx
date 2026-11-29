/** Ícones de linha (estilo Lucide) dos botões principais da tela inicial. Herdam a cor do texto do botão. */
function Icone({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function IconeMontarEscala() {
  return (
    <Icone>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8" />
      <path d="M3 10h18" />
      <path d="M16 19h6" />
      <path d="M19 16v6" />
    </Icone>
  );
}

export function IconeVoluntarios() {
  return (
    <Icone>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Icone>
  );
}

export function IconeCompromissos() {
  return (
    <Icone>
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </Icone>
  );
}

/** Programação do culto: prancheta com a ordem do culto e um relógio (mesmo desenho do ícone do topo). */
export function IconeProgramacaoGrande() {
  return (
    <Icone>
      <rect x="3" y="4" width="11.5" height="17" rx="2" />
      <rect x="6.25" y="2.5" width="5" height="3" rx="1" />
      <path d="M6.5 10h5M6.5 13.5h5M6.5 17h3" />
      <circle cx="18.5" cy="16.5" r="3.5" />
      <path d="M18.5 15v1.5l1 1" />
    </Icone>
  );
}

export function IconeMinhasEscalas() {
  return (
    <Icone>
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="m9 16 2 2 4-4" />
    </Icone>
  );
}

export function IconeDisponibilidade() {
  return (
    <Icone>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </Icone>
  );
}

export function IconeVagas() {
  return (
    <Icone>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" x2="19" y1="8" y2="14" />
      <line x1="22" x2="16" y1="11" y2="11" />
    </Icone>
  );
}

/** Ícones pequenos dos links do rodapé da tela inicial. */
function IconePequeno({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function IconeOcorrencias() {
  return (
    <IconePequeno>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </IconePequeno>
  );
}

/** Lista com horários (programação do culto). */
export function IconeProgramacao() {
  return (
    <IconePequeno>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <circle cx="3.5" cy="6" r="1" />
      <circle cx="3.5" cy="12" r="1" />
      <circle cx="3.5" cy="18" r="1" />
    </IconePequeno>
  );
}

export function IconeSugestoes() {
  return (
    <IconePequeno>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </IconePequeno>
  );
}

export function IconeErroOuIdeia() {
  return (
    <IconePequeno>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M12 7v4" />
      <path d="M12 14h.01" />
    </IconePequeno>
  );
}

export function IconeApoie() {
  return (
    <IconePequeno>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </IconePequeno>
  );
}

export function IconePop() {
  return (
    <IconePequeno>
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="m9 14 2 2 4-4" />
    </IconePequeno>
  );
}
