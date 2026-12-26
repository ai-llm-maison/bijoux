/* Catalogue de démonstration — La Caverne de Micka, bijoux en acier inoxydable.
   Modifiable depuis l'espace Administration (enregistré dans le navigateur). */
window.BIJOUX = {
  categories: [
    { slug: "bagues",     name: "Bagues",           img: "images/bagues-roc.jpg",             desc: "Acier 316L, poli ou brossé : la bague qu'on ne quitte plus." },
    { slug: "colliers",   name: "Colliers",          img: "images/colliers-veine.jpg",         desc: "Chaînes et pendentifs en acier : discrets le jour, présents le soir." },
    { slug: "boucles",    name: "Boucles d'oreilles", img: "images/boucles-echo.jpg",          desc: "Créoles et pendantes légères, en acier inoxydable." },
    { slug: "bracelets",  name: "Bracelets",         img: "images/bracelets-grille.jpg",       desc: "Maille, chaîne ou jonc : au poignet, une ligne d'acier." },
    { slug: "parures",    name: "Parures",           img: "images/parures-duo.jpg",            desc: "Deux pièces assorties, pensées pour aller ensemble." }
  ],
  products: [
    {
      slug: "bagues-roc",
      name: "Roc",
      category: "bagues",
      price: 39,
      material: "Acier inoxydable 316L · finition brossée",
      description: "Un large anneau d'acier brossé, au profil bombé, comme un galet usé par l'eau. Il ne craint ni l'eau ni le sport et garde sa teinte grise, année après année.",
      details: ["Acier inoxydable 316L, finition brossée", "Largeur 6 mm, profil bombé", "Hypoallergénique — convient aux peaux sensibles", "Résistant à l'eau : douche, mer, sport"],
      stock: 14, badge: "Signature", img: "images/bagues-roc.jpg", featured: true
    },
    {
      slug: "bagues-faille",
      name: "Faille",
      category: "bagues",
      price: 29,
      material: "Acier inoxydable 316L · finition polie",
      description: "Plusieurs fins anneaux d'acier poli, côte à côte, comme une faille dans la roche. Assez discrète pour être portée tous les jours, seule ou empilée.",
      details: ["Acier inoxydable 316L, poli miroir", "Anneaux multiples, largeur totale 5 mm", "Légère : 3 g environ", "Ne noircit pas, ne vert-de-grise pas"],
      stock: 22, badge: "", img: "images/bagues-faille.jpg", featured: false
    },
    {
      slug: "bagues-eclat-caverne",
      name: "Éclat de Caverne",
      category: "bagues",
      price: 49,
      material: "Acier inoxydable 316L · zirconium",
      description: "Un zirconium rond, taillé en brillant, serti sur quatre griffes d'acier poli. L'éclat d'un solitaire, la solidité de l'acier : la pièce signature de la caverne.",
      details: ["Acier inoxydable 316L, poli miroir", "Zirconium taille brillant, 6 mm", "Monture à quatre griffes", "Résistant à l'eau, hypoallergénique"],
      stock: 9, badge: "Signature", img: "images/bagues-eclat-caverne.jpg", featured: true
    },
    {
      slug: "colliers-veine",
      name: "Veine",
      category: "colliers",
      price: 45,
      material: "Acier inoxydable 316L · maille jaseron",
      description: "Une chaîne jaseron d'acier poli, comme une veine de métal clair. Elle se porte seule ou avec un pendentif, au quotidien, sans jamais se ternir.",
      details: ["Acier inoxydable 316L, maille jaseron", "Longueur 55 cm, largeur 5 mm", "Fermoir mousqueton renforcé", "Résistant à l'eau et à la transpiration"],
      stock: 17, badge: "", img: "images/colliers-veine.jpg", featured: true
    },
    {
      slug: "colliers-stalactite",
      name: "Stalactite",
      category: "colliers",
      price: 35,
      material: "Acier inoxydable 316L · pendentif goutte",
      description: "Une goutte d'acier poli, comme une stalactite prise dans la lumière, au bout d'une chaîne fine. Elle capte les regards sans peser sur le cou.",
      details: ["Acier inoxydable 316L", "Pendentif goutte 14 × 8 mm, poli miroir", "Chaîne 45 cm, réglable à 50 cm", "Hypoallergénique"],
      stock: 12, badge: "", img: "images/colliers-stalactite.jpg", featured: false
    },
    {
      slug: "boucles-echo",
      name: "Écho",
      category: "boucles",
      price: 25,
      material: "Acier inoxydable 316L · créoles plates",
      description: "Des créoles plates en acier poli, légères comme deux échos. Elles se glissent sous les cheveux et suivent le mouvement sans tirer le lobe.",
      details: ["Acier inoxydable 316L, finition polie", "Diamètre 24 mm, épaisseur 4 mm", "Fermoir à charnière", "Vendues par paire — hypoallergéniques"],
      stock: 20, badge: "", img: "images/boucles-echo.jpg", featured: false
    },
    {
      slug: "boucles-goutte-froide",
      name: "Goutte Froide",
      category: "boucles",
      price: 29,
      material: "Acier inoxydable 316L · pendantes",
      description: "Deux gouttes d'acier poli suspendues à un crochet fin : elles tombent juste sous le lobe et accrochent la lumière d'un éclat net, presque glacial.",
      details: ["Acier inoxydable 316L, poli miroir", "Hauteur 28 mm, goutte 16 mm", "Crochet sécurisé", "Poids par paire : 3,2 g"],
      stock: 11, badge: "Nouveauté", img: "images/boucles-goutte-froide.jpg", featured: false
    },
    {
      slug: "bracelets-grille",
      name: "Grille",
      category: "bracelets",
      price: 35,
      material: "Acier inoxydable 316L · maille milanaise",
      description: "Un bracelet en maille milanaise, souple comme un ruban d'acier. Il épouse le poignet, se porte sous une manche ou à découvert, et ne se ternit jamais.",
      details: ["Acier inoxydable 316L, maille milanaise", "Longueur 19 cm, largeur 6 mm", "Fermoir magnétique avec sécurité", "Résistant à l'eau"],
      stock: 16, badge: "", img: "images/bracelets-grille.jpg", featured: true
    },
    {
      slug: "bracelets-chainon",
      name: "Chaînon",
      category: "bracelets",
      price: 32,
      material: "Acier inoxydable 316L · maille curb brossée",
      description: "Une chaîne à gros maillons brossés, fermée par un mousqueton d'acier. Un bracelet solide, pour homme ou femme, au point de ne plus y penser.",
      details: ["Acier inoxydable 316L, finition brossée", "Longueur 20 cm, largeur 8 mm", "Fermoir mousqueton", "Résistant à l'eau, hypoallergénique"],
      stock: 13, badge: "", img: "images/bracelets-chainon.jpg", featured: false
    },
    {
      slug: "parures-duo",
      name: "Duo",
      category: "parures",
      price: 59,
      material: "Acier inoxydable 316L · collier et boucles",
      description: "Un collier à pendentif rond et ses boucles assorties, en acier poli : une puce et deux pendantes fines, pour un ensemble cohérent du matin au soir.",
      details: ["Acier inoxydable 316L, poli miroir", "Collier 45 cm à pendentif rond", "Boucles : une puce et une paire de pendantes", "Écrin et pochon inclus"],
      stock: 7, badge: "Coffret", img: "images/parures-duo.jpg", featured: false
    }
  ]
};
