export const regions = {
  france: { label: 'France', source: 'https://www.entrecote.fr/la-carte/' },
  barcelona: { label: 'Barcelona', source: 'https://www.entrecote.fr/es/el-menu/' },
};

export const dishes = [
  {
    id: 'profiteroles', title: ['Profiteroles', 'au chocolat'], price: 8.5,
    description: 'Golden choux with vanilla ice cream, warm dark chocolate and flaked almonds.',
    detail: 'The pastry chef delivers the choux daily. The kitchen fills them with vanilla ice cream and finishes them with warm dark chocolate and flaked almonds.',
    ingredients: [['chocolat', 'Dark chocolate'], ['amandes', 'Flaked almonds']], tone: '#261916', linen: '#ddc7a9',
  },
  {
    id: 'fondant', title: ['Fondant maison', 'au chocolat'], price: 8,
    description: 'The house’s soft-centered chocolate cake.',
    ingredients: [['chocolat', 'Chocolate']], tone: '#34201a', linen: '#dcd0b9',
  },
  {
    id: 'mont-blanc', title: ['Le Mont Blanc'], price: 8,
    description: 'The classic chestnut dessert, named for the Alpine peak.',
    tone: '#392a21', linen: '#ddceb6',
  },
  {
    id: 'creme-caramel', title: ['Crème', 'caramel'], price: 8,
    description: 'Soft custard with a layer of amber caramel.',
    ingredients: [['caramel', 'Caramel']], tone: '#45301b', linen: '#e6cda0',
  },
  {
    id: 'vacherin', title: ['Vacherin', 'au chocolat'], price: 8.5,
    description: 'Meringue, vanilla and praline ice creams, hot chocolate sauce and house whipped cream.',
    detail: 'Meringue gives the two ice creams a crisp counterpart. The kitchen finishes this house dessert with hot chocolate and its own whipped cream.',
    ingredients: [['meringue', 'Meringue'], ['chocolat', 'Chocolate']], tone: '#3b3028', linen: '#f4e6cf',
  },
  {
    id: 'melba', title: ['Fruits', 'Melba'], price: 8.5,
    description: 'Fruit served Melba-style. Ask which fruit is on the menu today.',
    tone: '#421d23', linen: '#e2c5b0',
  },
  {
    id: 'kirsch', title: ['Fruits rafraîchis', 'au kirsch'], price: 8,
    description: 'Chilled fruit with kirsch, a cherry spirit.',
    tone: '#3b2125', linen: '#e6cdbf',
  },
  {
    id: 'tartes', title: ['Tartes', 'maison'], price: 8,
    description: 'House-made fruit tarts. Ask about the seasonal selection.',
    tone: '#43311e', linen: '#e7d1ab',
  },
  {
    id: 'sorbets', title: ['Glaces', 'et sorbets'], price: 8,
    description: 'A selection of ice creams and sorbets from La Compagnie des Desserts.',
    detail: 'Ask your server which flavors are available when you visit.',
    tone: '#43272d', linen: '#e4d1c9',
  },
  {
    id: 'jamaique', title: ['Surprise', 'de la Jamaïque'], price: 8,
    description: 'The Jamaica Surprise from the house dessert menu.',
    detail: 'The restaurant lists it by name. Ask your server how the kitchen prepares it.',
    tone: '#3a261d', linen: '#e0c5a8',
  },
  {
    id: 'liegeois', title: ['Les liégeois'], price: 8,
    description: 'A choice of coffee, chocolate or praline liégeois.',
    detail: 'The menu lists three flavors. In Barcelona, the praline version is listed with caramel.',
    tone: '#30231c', linen: '#d8c3aa',
  },
  {
    id: 'mousse', title: ['Mousse', 'au chocolat'], price: 8,
    description: 'Chocolate mousse from the house dessert menu.',
    ingredients: [['chocolat', 'Chocolate']], tone: '#2b1c1b', linen: '#d7c2ae',
  },
  {
    id: 'fromages', title: ['Plateau', 'de fromages'], price: 8.5,
    description: 'A selection of cheeses from the dessert menu.',
    detail: 'The Barcelona menu lists the price per person. Ask your server which cheeses are being served.',
    tone: '#373329', linen: '#e5d8bd',
  },
  {
    id: 'cote-dor', title: ['Coupe', 'Côte d’Or'], price: 8.5,
    description: 'The Côte d’Or dessert coupe. Ask your server about its flavors.',
    tone: '#34221f', linen: '#d6bca4',
  },
  {
    id: 'ananas', title: ['Ananas frais', 'au marasquin'], price: 8.5,
    description: 'Fresh pineapple served with maraschino liqueur.',
    ingredients: [['ananas', 'Fresh pineapple']], tone: '#3d301a', linen: '#ead4a2',
  },
  {
    id: 'jack', title: ['Coupe', 'Jack'], price: 8.5,
    description: 'The house’s Coupe Jack. Ask your server what goes into this dessert.',
    tone: '#3c291e', linen: '#ddc4a7',
  },
  {
    id: 'semi-fredo', title: ['Semi-fredo', 'au Grand Marnier'], price: 8.5,
    description: 'A frozen dessert flavored with Grand Marnier.',
    tone: '#422b1e', linen: '#e9cda6',
  },
  {
    id: 'streza', title: ['Coupe', 'Stréza'], price: 8.5,
    description: 'The house’s Coupe Stréza, served in a dessert glass.',
    tone: '#3e262a', linen: '#e3c9c1',
  },
  {
    id: 'dame-blanche', title: ['Dame', 'Blanche'], price: 8.5, region: 'barcelona',
    description: 'A classic ice-cream coupe listed on the Barcelona menu.',
    detail: 'Ask your server which toppings come with the Barcelona version.',
    tone: '#37302a', linen: '#ece3cc',
  },
  {
    id: 'colonel', title: ['Le Colonel'], price: 8.5, region: 'barcelona',
    description: 'A classic sorbet dessert listed on the Barcelona menu.',
    detail: 'Ask your server how the kitchen prepares its version of Le Colonel.',
    tone: '#363624', linen: '#eae0b7',
  },
];
