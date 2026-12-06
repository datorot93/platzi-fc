/** Datos ficticios. Ningún nombre corresponde a un club o jugador real a propósito. */
export interface TeamSeed {
  name: string;
  shortCode: string;
  city: string;
  stadium: string;
  colors: [string, string];
}

export const TEAMS: readonly TeamSeed[] = [
  { name: 'Platzi FC', shortCode: 'PFC', city: 'Villa Código', stadium: 'Estadio Platzi', colors: ['#0b1f3a', '#00c46a'] },
  { name: 'Unión Ribera', shortCode: 'URI', city: 'Ribera del Sol', stadium: 'Campo de la Ribera', colors: ['#b91c1c', '#fef3c7'] },
  { name: 'Atlético Sierra Alta', shortCode: 'ASA', city: 'Sierra Alta', stadium: 'Estadio de la Sierra', colors: ['#1d4ed8', '#ffffff'] },
  { name: 'CD Puerto Viento', shortCode: 'CPV', city: 'Puerto Viento', stadium: 'Estadio del Faro', colors: ['#0e7490', '#f8fafc'] },
  { name: 'Deportivo Valdeluna', shortCode: 'DVL', city: 'Valdeluna', stadium: 'Estadio Lunar', colors: ['#4c1d95', '#e9d5ff'] },
  { name: 'Racing Costaclara', shortCode: 'RCC', city: 'Costaclara', stadium: 'Estadio de la Costa', colors: ['#15803d', '#ffffff'] },
  { name: 'SD Campoverde', shortCode: 'SDC', city: 'Campoverde', stadium: 'Estadio Municipal de Campoverde', colors: ['#166534', '#facc15'] },
  { name: 'CF Torremar', shortCode: 'CFT', city: 'Torremar', stadium: 'Estadio de la Torre', colors: ['#1e3a8a', '#fbbf24'] },
  { name: 'Sporting Peñaroja', shortCode: 'SPR', city: 'Peñaroja', stadium: 'Estadio de la Peña', colors: ['#991b1b', '#111827'] },
  { name: 'UD Llanura', shortCode: 'UDL', city: 'Llanuras del Norte', stadium: 'Estadio de la Llanura', colors: ['#ca8a04', '#1f2937'] },
  { name: 'Club Monteoscuro', shortCode: 'CMO', city: 'Monteoscuro', stadium: 'Estadio del Monte', colors: ['#111827', '#f97316'] },
  { name: 'Olímpico Riofrío', shortCode: 'ORF', city: 'Riofrío', stadium: 'Estadio del Río', colors: ['#0369a1', '#e0f2fe'] },
  { name: 'Arenas CF', shortCode: 'ARE', city: 'Arenas Doradas', stadium: 'Estadio de las Arenas', colors: ['#d97706', '#ffffff'] },
  { name: 'Ciudad Nueva FC', shortCode: 'CNF', city: 'Ciudad Nueva', stadium: 'Estadio Nuevo', colors: ['#be123c', '#fff1f2'] },
  { name: 'Atlético Valleverde', shortCode: 'AVV', city: 'Valleverde', stadium: 'Estadio del Valle', colors: ['#047857', '#d1fae5'] },
  { name: 'CD Lagoazul', shortCode: 'CDL', city: 'Lagoazul', stadium: 'Estadio del Lago', colors: ['#2563eb', '#dbeafe'] },
  { name: 'Estrella del Sur CF', shortCode: 'EDS', city: 'Bahía Sur', stadium: 'Estadio de la Bahía', colors: ['#7c2d12', '#fde68a'] },
  { name: 'Castillo Viejo CF', shortCode: 'CVC', city: 'Castillo Viejo', stadium: 'Estadio del Castillo', colors: ['#57534e', '#fafaf9'] },
  { name: 'Marisol FC', shortCode: 'MSF', city: 'Marisol', stadium: 'Estadio Marisol', colors: ['#0891b2', '#fef9c3'] },
  { name: 'Deportivo Cumbre', shortCode: 'DCU', city: 'La Cumbre', stadium: 'Estadio de la Cumbre', colors: ['#334155', '#a3e635'] },
];

export const FIRST_NAMES = [
  'Adrián', 'Álvaro', 'Andrés', 'Bruno', 'Carlos', 'Dani', 'Diego', 'Eduardo', 'Emilio', 'Enzo', 'Fabián', 'Felipe',
  'Gael', 'Gonzalo', 'Hugo', 'Iker', 'Iván', 'Javier', 'Joel', 'Jorge', 'Julián', 'Leo', 'Lucas', 'Luis', 'Marco',
  'Mateo', 'Martín', 'Matías', 'Nico', 'Óscar', 'Pablo', 'Rafael', 'Raúl', 'Rodrigo', 'Samuel', 'Santiago', 'Sergio',
  'Simón', 'Tomás', 'Unai', 'Víctor', 'Yeray', 'Kofi', 'Luka', 'Malik', 'Noah', 'Théo', 'Yuto', 'Amadou', 'Bastian',
];

export const LAST_NAMES = [
  'Aranda', 'Barrios', 'Benítez', 'Cabello', 'Calvo', 'Cano', 'Castaño', 'Cifuentes', 'Collado', 'Cordero', 'Durán',
  'Escudero', 'Esteve', 'Ferrer', 'Fuentes', 'Galindo', 'Gallardo', 'Garrido', 'Guerra', 'Ibarra', 'Lozano', 'Luque',
  'Maldonado', 'Marín', 'Medina', 'Montero', 'Mora', 'Nieto', 'Olmedo', 'Ortega', 'Pastor', 'Peña', 'Prieto', 'Quintero',
  'Rivas', 'Robles', 'Rojas', 'Salvador', 'Santana', 'Serrano', 'Soler', 'Tapia', 'Toledo', 'Valero', 'Vega', 'Velasco',
  'Vidal', 'Zamora', 'Okafor', 'Mbeki', 'Lindqvist', 'Moreau', 'Tanaka', 'Kowalski', 'Novak', 'Ferreira', 'Brandt',
];

export const NATIONALITIES = ['ES', 'ES', 'ES', 'ES', 'ES', 'AR', 'CO', 'MX', 'UY', 'PT', 'FR', 'BR', 'NG', 'SE', 'JP', 'HR', 'DE'];

export const REFEREES = [
  'Álvaro Ruiz Campos', 'Marta Llorente Vidal', 'Jesús Ortega Pinto', 'Clara Benet Soto', 'Ramón Iglesias Lago',
  'Sonia Prados Gil', 'Tomás Herrera Mena', 'Inés Carrasco Vela',
];

export const STAFF = [
  { role: 'head_coach', name: 'Ernesto Valcárcel' },
  { role: 'assistant_coach', name: 'Lucía Domènech' },
  { role: 'goalkeeper_coach', name: 'Paco Arteaga' },
  { role: 'physio', name: 'Nuria Saldaña' },
] as const;
