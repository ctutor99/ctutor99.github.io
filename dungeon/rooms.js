export const rooms = {
  games: {
    name: 'Game Projects',
    doors: { south: 'hub' },
    objects: [
      { kind: 'computer', name: 'Lab 13', x: 30, y: 41, width: 32, height: 32, href: 'games/lab-13/' },
      { kind: 'computer', name: 'This Site', x: 80, y: 34, width: 32, height: 32, href: 'games/portfolio/', screen: 'blueCRT' },
      { kind: 'computer', name: 'Crescendoze', x: 130, y: 41, width: 32, height: 32, href: 'games/crescendoze/', screen: 'amberCRT' },
    ],
  },
  hub: {
    name: 'Hub',
    doors: { north: 'games', west: 'experience', east: 'about', south: 'baking' },
    objects: [],
  },
  experience: {
    name: 'Experience',
    doors: { east: 'hub' },
    objects: [
      { kind: 'board', name: 'Experience', action: 'Read Experience', x: 74, y: 38, width: 44, height: 28, href: 'experience.html' },
    ],
  },
  about: {
    name: 'About Me',
    doors: { west: 'hub' },
    objects: [
      { kind: 'photo', name: 'About Me', action: 'Read About Me', x: 81, y: 38, width: 30, height: 29, href: 'index.html' },
    ],
  },
  baking: {
    name: 'Baking',
    doors: { north: 'hub' },
    objects: [
      { kind: 'oven', name: 'Baking', action: 'Open the recipe book', x: 78, y: 55, width: 36, height: 32, href: 'baking.html' },
    ],
  },
};
