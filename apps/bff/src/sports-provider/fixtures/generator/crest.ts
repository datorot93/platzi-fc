/** Escudo SVG ficticio: un blasón de dos colores con las siglas del equipo. */
export function crestSvg(team: { shortName: string; colors: [string, string] }): string {
  const [primary, secondary] = team.colors;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" width="64" height="72" aria-hidden="true">
  <path d="M32 2 L60 10 V34 C60 52 47 64 32 70 C17 64 4 52 4 34 V10 Z" fill="${primary}" stroke="${secondary}" stroke-width="3"/>
  <path d="M32 6 V66 C45 60 56 50 56 34 V13 Z" fill="${secondary}" opacity="0.35"/>
  <text x="32" y="42" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="700" fill="#ffffff" stroke="${primary}" stroke-width="0.6">${team.shortName}</text>
</svg>
`;
}
