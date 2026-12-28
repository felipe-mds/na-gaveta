// Os 20 clubes da Série A de 2026, do último ao campeão. Escudos: desenhos próprios nas cores de cada clube, não os oficiais.
// f: forma do escudo (0 a 3), p: listras do escudo, ic: símbolo
const CLUBES = (() => {
  const K = (nome, sigla, cam, c1, c2, c3, cal, meia, gol, f, p, ic, bg, fg) => ({ nome, sigla, cam, c1, c2, c3, cal, meia, gol, bola: '#f04e23', esc: { f, p, ic, bg, fg } });
  const W = '#ffffff', B = '#15171c';
  return [
    K('Chapecoense', 'CHA', 'lisa', '#0b8a4b', W, W, '#0b8a4b', '#0b8a4b', '#f2b705', 1, 'aro', 'folha', '#0b8a4b', W),
    K('Remo', 'REM', 'lisa', '#14264d', W, W, '#14264d', '#14264d', '#e4572e', 0, 'banda', 'pata', '#14264d', W),
    K('Internacional', 'INT', 'lisa', '#d5121e', W, W, W, W, '#2a9d57', 1, 'aro', 'tocha', '#d5121e', W),
    K('Botafogo', 'BOT', 'listras', B, W, W, B, '#8d949b', '#e9c46a', 2, 'listras', 'estrela', B, W),
    K('Mirassol', 'MIR', 'lisa', '#f7d117', '#0e7a3f', '#0e7a3f', '#0e7a3f', '#f7d117', '#7a3fa0', 3, 'metade', 'sol', '#0e7a3f', '#f7d117'),
    K('Grêmio', 'GRE', 'tri', '#0d9ad6', B, W, B, W, '#f2741f', 1, 'faixas', 'chapeu', '#0d9ad6', W),
    K('Vitória', 'VIT', 'faixas', '#d8121b', B, B, W, B, '#1f9e8f', 0, 'faixas', 'juba', '#d8121b', W),
    K('Coritiba', 'CFC', 'peito', W, '#006b3f', '#006b3f', B, W, '#d9472b', 1, 'aro', 'pinheiro', '#006b3f', W),
    K('Corinthians', 'COR', 'lisa', W, B, B, B, W, '#e8b800', 1, 'aro', 'espada', B, W),
    K('São Paulo', 'SAO', 'peito', W, '#e01e26', B, W, W, '#2f9e6a', 2, 'peito', 'coroa', '#e01e26', W),
    K('Atlético-MG', 'CAM', 'listras', B, W, W, B, W, '#d94fa0', 0, 'listras', 'galo', B, W),
    K('Vasco', 'VAS', 'faixa', B, W, W, B, B, '#f08a24', 3, 'faixa', 'barco', B, W),
    K('RB Bragantino', 'RBB', 'lisa', W, '#d2122e', '#14264d', W, W, '#33404f', 3, 'banda', 'chifres', '#d2122e', W),
    K('Santos', 'SAN', 'lisa', W, B, B, W, W, '#2aa7c9', 0, 'metade', 'peixe', B, W),
    K('Athletico-PR', 'CAP', 'listras', '#c8102e', B, B, B, B, '#d6e04a', 2, 'diagonal', 'vento', '#c8102e', W),
    K('Bahia', 'BAH', 'lisa', W, '#0a63b0', '#e01e26', '#0a63b0', '#e01e26', '#f2c230', 1, 'peito', 'onda', '#0a63b0', W),
    K('Fluminense', 'FLU', 'tri', '#8a1538', '#00613c', W, W, W, '#f2c230', 0, 'metade', 'chama', '#8a1538', W),
    K('Cruzeiro', 'CRU', 'lisa', '#0a3fa8', W, W, W, '#0a3fa8', '#e9d94a', 1, 'aro', 'raposa', '#0a3fa8', W),
    K('Palmeiras', 'PAL', 'lisa', '#0a6b3d', W, W, W, '#0a6b3d', '#e2562f', 1, 'aro', 'palmeira', '#0a6b3d', W),
    K('Flamengo', 'FLA', 'faixas', '#d01020', B, B, W, '#d01020', '#e8e23a', 0, 'faixas', 'asa', '#d01020', W)];
})();
// Elencos de dezembro de 2026 (en.wikipedia.org). g: goleiro; j: [nome, camisa, pé, especialidade: c curva, f força, p precisão]. A especialidade é invenção do jogo. O pé é aproximado; dá para trocar no editor.
const JOGADORES = {
  FLA: { g: 'Rossi', j: [['Arrascaeta', 10, 'D', 'c'], ['Lucas Paquetá', 11, 'E', 'c'], ['Léo Pereira', 4, 'E', 'f'], ['De la Cruz', 18, 'D', 'p'], ['Pedro', 9, 'D', 'p']] },
  PAL: { g: 'Carlos Miguel', j: [['Andreas Pereira', 8, 'D', 'f'], ['Jhon Arias', 11, 'D', 'c'], ['Ramón Sosa', 19, 'D', 'c'], ['Paulinho', 10, 'D', 'p'], ['Vitor Roque', 9, 'D', 'f']] },
  CRU: { g: 'Cássio', j: [['Matheus Pereira', 10, 'E', 'c'], ['Gerson', 8, 'E', 'p'], ['Kaio Jorge', 19, 'D', 'p'], ['Lucas Silva', 16, 'D', 'f'], ['Gabriel Pec', 77, 'E', 'c']] },
  FLU: { g: 'Fábio', j: [['Hulk', 7, 'E', 'f'], ['Lucho Acosta', 32, 'D', 'p'], ['Savarino', 11, 'D', 'c'], ['Soteldo', 30, 'D', 'c'], ['Germán Cano', 14, 'D', 'p']] },
  BAH: { g: 'Ronaldo', j: [['Everton Ribeiro', 10, 'E', 'c'], ['Rodrigo Nestor', 11, 'E', 'c'], ['Caio Alexandre', 8, 'D', 'p'], ['Erick Pulga', 16, 'D', 'c'], ['Willian José', 12, 'D', 'f']] },
  CAP: { g: 'Santos', j: [['Zapelli', 10, 'E', 'c'], ['Mendoza', 7, 'E', 'f'], ['Viveros', 9, 'D', 'f'], ['João Cruz', 8, 'D', 'p'], ['Luiz Gustavo', 14, 'D', 'f']] },
  SAN: { g: 'Diógenes', j: [['Neymar', 10, 'D', 'c'], ['P. Coutinho', 11, 'D', 'c'], ['Rollheiser', 32, 'E', 'p'], ['Gabigol', 9, 'E', 'f'], ['Cebolinha', 7, 'D', 'c']] },
  RBB: { g: 'Cleiton', j: [['Rodriguinho', 20, 'D', 'p'], ['Lucas Barbosa', 21, 'E', 'c'], ['Eduardo Sasha', 8, 'D', 'p'], ['Isidro Pitta', 9, 'D', 'f'], ['Eric Ramires', 7, 'D', 'p']] },
  VAS: { g: 'Léo Jardim', j: [['Lucas Piton', 6, 'E', 'c'], ['Johan Rojas', 10, 'D', 'c'], ['Thiago Mendes', 23, 'D', 'p'], ['Nuno Moreira', 17, 'D', 'c'], ['Andrés Gómez', 11, 'E', 'f']] },
  CAM: { g: 'Everson', j: [['Gustavo Scarpa', 10, 'E', 'c'], ['Bernard', 11, 'D', 'p'], ['Igor Gomes', 17, 'D', 'c'], ['Fred', 7, 'E', 'p'], ['Cuello', 28, 'D', 'f']] },
  SAO: { g: 'Rafael', j: [['Lucas Moura', 7, 'D', 'f'], ['Luciano', 10, 'E', 'p'], ['Marcos Antônio', 8, 'D', 'c'], ['Calleri', 9, 'D', 'p'], ['Ferreira', 11, 'D', 'c']] },
  COR: { g: 'Hugo Souza', j: [['Memphis Depay', 10, 'D', 'f'], ['Rodrigo Garro', 8, 'E', 'c'], ['Breno Bidon', 7, 'E', 'p'], ['Lingard', 77, 'D', 'p'], ['Carrillo', 19, 'D', 'c']] },
  CFC: { g: 'Pedro Morisco', j: [['Josué', 10, 'E', 'c'], ['Pedro Rocha', 32, 'D', 'p'], ['Breno Lopes', 77, 'E', 'f'], ['Sebastián Gómez', 19, 'D', 'p'], ['Lucas Ronier', 11, 'E', 'c']] },
  VIT: { g: 'Lucas Arcanjo', j: [['Matheuzinho', 10, 'D', 'p'], ['Marinho', 7, 'E', 'c'], ['Renato Kayzer', 79, 'D', 'f'], ['Pochettino', 8, 'E', 'c'], ['Baralhas', 44, 'D', 'p']] },
  GRE: { g: 'Weverton', j: [['Jovane Cabral', 77, 'D', 'f'], ['Krovinović', 10, 'D', 'c'], ['Tetê', 11, 'E', 'c'], ['Braithwaite', 22, 'D', 'p'], ['Villasanti', 20, 'D', 'p']] },
  MIR: { g: 'Walter', j: [['Chico Kim', 10, 'D', 'p'], ['Shaylon', 7, 'E', 'c'], ['Alesson', 77, 'D', 'f'], ['Negueba', 11, 'E', 'c'], ['José Aldo', 21, 'D', 'p']] },
  BOT: { g: 'Gabriel Batista', j: [['Ziyech', 22, 'E', 'c'], ['Álvaro Montoro', 10, 'D', 'p'], ['Edenilson', 88, 'D', 'f'], ['Danilo', 8, 'E', 'p'], ['Arthur Cabral', 19, 'D', 'f']] },
  INT: { g: 'Kauan Jesus', j: [['Alan Patrick', 10, 'D', 'c'], ['Carbonero', 7, 'D', 'f'], ['Vitinho', 28, 'D', 'c'], ['Paulinho', 27, 'D', 'p'], ['Calebe', 30, 'E', 'p']] },
  REM: { g: 'Marcelo Rangel', j: [['Yago Pikachu', 22, 'D', 'c'], ['Jajá', 7, 'D', 'f'], ['Leonel Picco', 14, 'D', 'p'], ['G. Taliari', 19, 'D', 'f'], ['David Braga', 26, 'D', 'p']] },
  CHA: { g: 'Anderson', j: [['Giovanni Augusto', 10, 'D', 'c'], ['Camilo', 27, 'D', 'p'], ['Max Alves', 22, 'D', 'c'], ['Bruno Matias', 16, 'D', 'f'], ['Maurício Garcez', 31, 'D', 'f']] }
};
const PROPRIOS = [['Craque', 10, 'D', 'c'], ['Tonho', 9, 'D', 'f'], ['Zeca', 8, 'E', 'p'], ['Dudu', 11, 'E', 'c'], ['Biro', 7, 'D', 'p']];
const FORMAS = ['M4 4H46V32Q46 48 25 56Q4 48 4 32Z', 'M25 4A25 25 0 1 1 24.9 4Z', 'M25 2 47 14V42L25 56 3 42V14Z', 'M4 9Q14 9 25 2 36 9 46 9V30Q46 48 25 56 4 48 4 30Z'];
// Símbolos em caixa de 24 x 24
const SIMBOLOS = {
  folha: 'M12 1Q22 8 13 18L13 23H11L11 18Q2 8 12 1Z', pata: 'M12 11Q19 13 18 19 16 23 12 21 8 23 6 19 5 13 12 11ZM5 6A2.4 3 0 1 1 4.9 6ZM9.500 2A2.300 3 0 1 1 9.400 2ZM15 2A2.300 3 0 1 1 14.900 2ZM19.500 6A2.400 3 0 1 1 19.400 6Z', tocha: 'M12 0Q19 6 15 11H9Q6 7 12 0ZM7 12H17L14 23H10Z',
  estrela: 'M12 1 15 9H23L16.500 14 19 22 12 17 5 22 7.500 14 1 9H9Z', sol: 'M12 6A6 6 0 1 1 11.900 6ZM11 0H13V4H11ZM11 20H13V24H11ZM0 11H4V13H0ZM20 11H24V13H20ZM3 4.400 4.400 3 7.200 5.800 5.800 7.200ZM19.600 3 21 4.400 18.200 7.200 16.800 5.800ZM5.800 16.800 7.200 18.200 4.400 21 3 19.600ZM18.200 16.800 21 19.600 19.600 21 16.800 18.200Z', chapeu: 'M7 13Q7 4 12 6 17 4 17 13ZM0 14Q12 18 24 14 21 21 12 21 3 21 0 14Z',
  juba: 'M12 0 15 4 20 3 20 8 24 12 20 16 20 21 15 20 12 24 9 20 4 21 4 16 0 12 4 8 4 3 9 4ZM8 9V12H10.500V9ZM13.500 9V12H16V9ZM10 15 12 18 14 15Z', pinheiro: 'M2 4Q12 11 22 4 20 11 13.500 11V14Q17 14 19 12 18 17 13.500 17V23H10.500V17Q6 17 5 12 7 14 10.500 14V11Q4 11 2 4Z', espada: 'M12 0 14 4V14H19V17H13.500V21H15V24H9V21H10.500V17H5V14H10V4Z', coroa: 'M1 5 7 11 12 2 17 11 23 5 20 18H4ZM4 20H20V23H4Z',
  galo: 'M7 9Q4 5 7 3 9 0 11 3 13 0 15 3 19 2 17 7 20 10 24 11 20 13 18 13 19 20 14 24H6Q9 16 7 9ZM13 8V10.500H15.500V8Z', barco: 'M11 1V15H3Q9 9 11 1ZM13 3Q21 8 21 15H13ZM1 17H23Q20 23 16 23H8Q4 23 1 17Z', chifres: 'M1 2Q2 9 8 9H16Q22 9 23 2 26 12 17 14L15 22H9L7 14Q-2 12 1 2Z', peixe: 'M0 12Q8 3 16 10L23 5Q20 12 23 19L16 14Q8 21 0 12ZM5 10V12.500H7.500V10Z', vento: 'M2 3H22L20 7H4ZM5 9H20L18 13H7ZM8 15H17L15 18H10ZM11 20H15L12 24Z',
  onda: 'M0 7 6 2 12 7 18 2 24 7V12L18 7 12 12 6 7 0 12ZM0 15 6 10 12 15 18 10 24 15V20L18 15 12 20 6 15 0 20Z', chama: 'M13 0Q14 6 18 9 22 17 16 22 18 16 12 12 7 16 9 22 2 19 5 11 11 7 13 0ZM12 15Q16 19 12 24 8 20 12 15Z', raposa: 'M1 1 8 7H16L23 1 22 13 12 23 2 13ZM6 11 10 14 6.500 14.500ZM18 11 14 14 17.500 14.500Z', palmeira: 'M12 7Q6 0 1 6 7 5 9 8 2 8 3 15 7 9 11 10 12 16 9 24H14Q15 16 13 10 17 9 21 15 22 8 15 8 17 5 23 6 18 0 12 7Z', asa: 'M1 4Q12 1 23 5 21 9 17 9 20 9 19 12 17 14 14 13 16 14 14 17 12 18 10 17 11 20 8 22 9 12 1 4Z'
};
// Peças de um escudo, na ordem de pintura: {d, c}. O mesmo desenho vira SVG nos menus e textura na camisa.
function escudo(t) {
  const c = t.clube >= 0 && t.esc === 4 ? CLUBES[t.clube].esc : null, base = FORMAS[c ? c.f : t.esc % 4], tinta = '#0c2a33';
  const P = { lisa: '', listras: 'M10 0h7v60h-7zM22 0h7v60h-7zM34 0h7v60h-7z', faixas: 'M0 9h50v8H0zM0 26h50v8H0zM0 43h50v8H0z', metade: 'M0 0h25v60H0z', diagonal: 'M0 6 50 40V54L0 20z', faixa: 'M0 6 50 40V54L0 20z', tri: 'M8 0h10v60H8zM32 0h10v60H32z', peito: 'M0 14h50v7H0zM0 25h50v7H0z' };
  if (!c) return { base, fundo: t.c1, borda: tinta, pecas: [{ d: P[t.cam] || '', c: t.c2 }, { d: 'M0 21h50v18H0z', c: tinta }], sigla: { y: 35.5, s: 16, c: '#ffffff' } };
  const q = CLUBES[t.clube], esc2 = c.p === 'metade' || c.p === 'faixas' || c.p === 'diagonal' ? q.c2 === '#ffffff' ? '#0c2a33' : q.c2 : c.p === 'peito' ? q.c3 : '#ffffff';
  const pal = { aro: [], listras: [{ d: 'M9 0h5v60H9zM18 0h4v60h-4zM28 0h4v60h-4zM36 0h5v60h-5z', c: '#ffffff' }], faixas: [{ d: 'M0 0h50v9H0zM0 18h50v9H0zM0 36h50v3H0z', c: esc2 }], metade: [{ d: 'M25 0h25v60H25z', c: q.sigla === 'SAN' ? '#4a4f57' : esc2 }], diagonal: [{ d: 'M0 0H50L0 42z', c: esc2 }], faixa: [{ d: 'M-4 4 4-2 54 36 46 44z', c: '#ffffff' }], banda: [{ d: 'M0 0h50v7H0z', c: q.c3 === '#ffffff' ? '#ffffff' : q.c3 }], peito: [{ d: 'M0 0h50v10H0z', c: esc2 }] }[c.p] || [];
  return { base, fundo: c.bg, borda: c.p === 'aro' ? c.bg : tinta, aro: c.p === 'aro' ? c.fg : null, pecas: [...pal, ...(c.p === 'listras' || c.p === 'faixa' ? [{ d: 'M25 7A14 14 0 1 1 24.900 7Z', c: c.bg }] : []), { d: 'M0 38h50v22H0z', c: c.fg }], icone: { d: SIMBOLOS[c.ic], c: c.fg }, sigla: { y: 49, s: 13, c: c.bg } };
}
