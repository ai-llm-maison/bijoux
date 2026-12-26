/* Catalogue de démonstration — Aillm Maison, joaillerie.
   Modifiable depuis l'espace Administration (enregistré dans le navigateur). */
window.BIJOUX = {
  categories: [
    { slug: "bagues",     name: "Bagues",           img: "images/bagues-solitaire-aube.jpg",  desc: "Solitaire, alliance, pierre de couleur : la bague comme signature." },
    { slug: "colliers",   name: "Colliers",          img: "images/colliers-goutte-dor.jpg",    desc: "Une chaîne fine, un pendentif qui capte la lumière." },
    { slug: "boucles",    name: "Boucles d'oreilles", img: "images/boucles-eclipse.jpg",       desc: "Du clou discret à la pendante qui accompagne le mouvement." },
    { slug: "bracelets",  name: "Bracelets",         img: "images/bracelets-riviere.jpg",      desc: "Maille d'or ou perles : au poignet, une ligne tenue." },
    { slug: "parures",    name: "Parures",           img: "images/parures-eclat.jpg",          desc: "Deux pièces qui se répondent, pensées ensemble." }
  ],
  products: [
    {
      slug: "bagues-solitaire-aube",
      name: "Aube",
      category: "bagues",
      price: 1290,
      material: "Or blanc 18 ct · diamant 0,50 ct",
      description: "Un diamant rond, taille brillant, posé sur une griffe fine en or blanc. Le solitaire « Aube » est pensé comme un point de lumière : discret de face, éclatant dès qu'on tourne la main.",
      details: ["Or blanc 18 carats, poli miroir", "Diamant rond 0,50 ct, couleur H, pureté SI", "Monture à quatre griffes, anneau 1,8 mm", "Livré dans un écrin en cuir et son certificat"],
      stock: 4, badge: "Signature", img: "images/bagues-solitaire-aube.jpg", featured: true
    },
    {
      slug: "bagues-alliance-tressage",
      name: "Tressage",
      category: "bagues",
      price: 490,
      material: "Or rose 18 ct · gravure torsadée",
      description: "Deux fils d'or rose s'enroulent l'un autour de l'autre : l'alliance « Tressage » raconte un lien qui tient. Le motif torsadé est gravé à la main, jamais tout à fait identique.",
      details: ["Or rose 18 carats", "Anneau largeur 2,6 mm, épaisseur 1,7 mm", "Gravure torsadée à la main", "Gravure d'un prénom ou d'une date offerte"],
      stock: 9, badge: "", img: "images/bagues-alliance-tressage.jpg", featured: false
    },
    {
      slug: "colliers-goutte-dor",
      name: "Goutte d'Or",
      category: "colliers",
      price: 890,
      material: "Or jaune 18 ct · citrine taille poire",
      description: "Une citrine taille poire, couleur miel profond, retenue par une goutte d'or jaune. La chaîne est fine à dessein : le regard va droit à la pierre.",
      details: ["Or jaune 18 carats", "Citrine naturelle taille poire, 8 × 11 mm", "Chaîne 42 cm, réglable à 40 cm", "Fermoir mousqueton"],
      stock: 6, badge: "", img: "images/colliers-goutte-dor.jpg", featured: true
    },
    {
      slug: "colliers-perle-du-soir",
      name: "Perle du Soir",
      category: "colliers",
      price: 690,
      material: "Or jaune 18 ct · perle de culture 10 mm",
      description: "Une perle blanche de 10 mm, brillance orient, suspendue à une maille d'or jaune. Un bijou de soirée qui supporte aussi la lumière du jour.",
      details: ["Or jaune 18 carats", "Perle de culture d'eau douce, 10 mm, nacre épaisse", "Chaîne 45 cm, maille forçat fine", "Chaque perle est unique : légères variations d'orient"],
      stock: 7, badge: "", img: "images/colliers-perle-du-soir.jpg", featured: false
    },
    {
      slug: "boucles-eclipse",
      name: "Éclipse",
      category: "boucles",
      price: 760,
      material: "Or blanc 18 ct · diamants",
      description: "Deux croissants de diamants sur or blanc, comme le dernier croissant de lune avant l'aube. Légères, elles suivent le mouvement de la tête sans tirer le lobe.",
      details: ["Or blanc 18 carats", "6 diamants ronds 0,015 ct chacun par boucle", "Hauteur 22 mm, crochet sécurisé", "Poids total par paire : 2,3 g"],
      stock: 5, badge: "", img: "images/boucles-eclipse.jpg", featured: false
    },
    {
      slug: "boucles-creoles-ondine",
      name: "Ondine",
      category: "boucles",
      price: 380,
      material: "Or jaune 18 ct · créoles torsadées",
      description: "Des créoles en or jaune, le corps torsadé comme un fil de cordage. Assez fines pour être portées tous les jours, assez présentes pour être vues.",
      details: ["Or jaune 18 carats", "Diamètre 24 mm, épaisseur 2,2 mm", "Fermoir à clipaud", "Poids par paire : 2,8 g"],
      stock: 12, badge: "", img: "images/boucles-creoles-ondine.jpg", featured: false
    },
    {
      slug: "bracelets-riviere",
      name: "Rivière",
      category: "bracelets",
      price: 1150,
      material: "Or jaune 18 ct · maille cheval",
      description: "Une rivière de maille souple en or jaune, fermée par un fermoir cliquet lisse. Elle tombe sur le poignet comme un ruban et se porte seule ou empilée.",
      details: ["Or jaune 18 carats", "Longueur 18 cm, largeur 4,5 mm", "Fermoir cliquet double sécurité", "Poids : 6,9 g"],
      stock: 3, badge: "", img: "images/bracelets-riviere.jpg", featured: true
    },
    {
      slug: "bracelets-perle-et-or",
      name: "Perle & Or",
      category: "bracelets",
      price: 320,
      material: "Perles de culture 4 mm · fermoir or jaune 18 ct",
      description: "Rang de petites perles de culture montées sur fil tressé, fermées par un fermoir rond en or jaune. Le bracelet qu'on garde au poignet toute l'année.",
      details: ["Perles de culture 4 mm", "Fermoir rond en or jaune 18 carats", "Longueur 17 cm", "Fil tressé haute résistance, montage à la main"],
      stock: 14, badge: "", img: "images/bracelets-perle-et-or.jpg", featured: false
    },
    {
      slug: "bagues-emeraude-du-jardin",
      name: "Émeraude du Jardin",
      category: "bagues",
      price: 2450,
      material: "Or jaune 18 ct · émeraude 1,2 ct · diamants",
      description: "Une émeraude verte profonde, taillée en rectangle à pans coupés, ceinte de dix-huit petits diamants. Une pièce unique : la pierre est sélectionnée à la main, il n'y en aura pas deux pareilles.",
      details: ["Or jaune 18 carats", "Émeraude naturelle, taille émeraude, 1,2 ct", "18 diamants ronds de 0,01 ct en couronne", "Pièce unique — certificat gemmologique fourni"],
      stock: 1, badge: "Pièce unique", img: "images/bagues-emeraude-du-jardin.jpg", featured: true
    },
    {
      slug: "parures-eclat",
      name: "Éclat",
      category: "parures",
      price: 1890,
      material: "Or jaune 18 ct · diamants",
      description: "Le collier Éclat — sept diamants ronds posés à distance égale sur une maille d'or — accompagné de ses puces assorties dans le même écrin. Une lumière discrète, portée au quotidien.",
      details: ["Or jaune 18 carats", "Collier 42 cm : 7 diamants ronds 0,02 ct", "Puces : diamants 0,05 ct chacun", "Poids total : 4,1 g"],
      stock: 4, badge: "Nouveauté", img: "images/parures-eclat.jpg", featured: false
    }
  ]
};
