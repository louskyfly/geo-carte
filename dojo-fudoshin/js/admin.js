const DEFAULT_DATA = {
  "club": {
    "nom": "Dojo Fudoshin",
    "slogan": "Karaté Contact & Yoseikan Budo à Marsillargues",
    "description": "Notre association existe depuis 23 ans et nous pratiquons le Karaté Contact ainsi que le Yoseikan Budo.",
    "presentation": {
      "titre": "Fudoshin — Esprit Imperturbable",
      "texte": "En Japonais, Fudoshin signifie \"esprit imperturbable\". C'est « un état mental qu'aucun élément extérieur ne peut venir troubler. C'est le calme intérieur qui permet de faire face, dans l'instant, à n'importe quelle situation. »",
      "source": "Encyclopédie des arts martiaux, Gabrielle et Roland Habersetzer"
    },
    "signification": { "fudo": "Stabilité, équilibre, force et concentration des énergies", "shin": "Esprit" },
    "lieu": { "titre": "Site d'entraînement", "adresse": "Dojo situé boulevard de la République 34590 Marsillargues" },
    "affiliations": [
      { "nom": "Préfecture de l'Hérault", "numero": "W343008141" },
      { "nom": "DDCS Jeunesse, Sport et Éducation populaire", "numero": "03414ET0088" },
      { "nom": "Fédération Française de Karaté", "numero": "340699" }
    ],
    "disciplines": [
      { "nom": "Karaté Contact", "description": "Art martial traditionnel mettant en avant la puissance, la précision et le contrôle.", "image": "assets/images/nos disciplines/affiche karate.jpg" },
      { "nom": "Yoseikan Budo", "description": "Art martial complet alliant karaté, judo, aïkido et armes traditionnelles.", "image": "assets/images/nos disciplines/affiche yoseikan.jpg" }
    ],
    "statistiques": [
      { "valeur": 23, "suffixe": " ans", "label": "D'existence" },
      { "valeur": 4, "suffixe": "", "label": "Enseignants qualifiés" },
      { "valeur": 2, "suffixe": "", "label": "Disciplines" },
      { "valeur": 3, "suffixe": "", "label": "Affiliations officielles" }
    ]
  },
  "enseignants": {
    "titre": "Nos Enseignants",
    "description": "Une équipe passionnée et qualifiée, dédiée à votre progression.",
    "enseignants": [
      { "id": 1, "nom": "Sanchez", "prenom": "Yannick", "grade": "5ème Dan Karaté", "titre": "Responsable technique et enseignant", "photo": "assets/images/enseignant1.jpg", "diplomes": ["B.E.E.S", "D.E.J.E.P.S. Perfectionnement sportif", "Coach A", "Médaille de la Jeunesse et des Sports échelon Bronze"], "presentation": "Responsable technique et enseignant du club depuis 2003.", "specialites": ["Karaté"] },
      { "id": 2, "nom": "Amoroso", "prenom": "Gérald", "grade": "3ème Dan", "titre": "Enseignant", "photo": "assets/images/enseignant2.jpg", "diplomes": ["TFP", "DAF", "Coach B"], "presentation": "Enseignant du club, titulaire du TFP et du DAF.", "specialites": ["Karaté"] },
      { "id": 3, "nom": "Faïsse", "prenom": "Jérôme", "grade": "3ème Dan", "titre": "Enseignant", "photo": "assets/images/enseignant3.jpg", "diplomes": ["DIF", "Coach B"], "presentation": "Titulaire du DIF, multiple médaillé en compétition nationale.", "specialites": ["Karaté", "Compétition"] },
      { "id": 4, "nom": "Palpacuer", "prenom": "Marc", "grade": "2ème Dan", "titre": "Enseignant", "photo": "assets/images/enseignant4.jpg", "diplomes": ["DAF"], "presentation": "Titulaire du DAF, multiple médaillé en compétition nationale.", "specialites": ["Karaté", "Compétition"] }
    ],
    "assistants": [
      { "nom": "Sanchez", "prenom": "Lucas", "grade": "1ère Dan", "role": "Assistant - AFA" },
      { "nom": "Amoroso", "prenom": "Lucas", "grade": "1er Dan", "role": "Assistant - AFA" }
    ]
  },
  "horaires": {
    "titre": "Horaires & Tarifs",
    "description": "Trouvez le créneau qui vous convient.",
    "horaires": [
      { "cours": "Enfants (5-8 ans)", "jour": "Mercredi", "heure_debut": "17:30", "heure_fin": "18:30", "niveau": "Tous niveaux", "lieu": "Dojo de la République - Marsillargues" },
      { "cours": "Enfants (8-14 ans)", "jour": "Mercredi", "heure_debut": "18:30", "heure_fin": "19:30", "niveau": "Tous niveaux", "lieu": "Dojo de la République - Marsillargues" },
      { "cours": "Enfants (8-14 ans)", "jour": "Vendredi", "heure_debut": "18:30", "heure_fin": "19:30", "niveau": "Tous niveaux", "lieu": "Dojo de la République - Marsillargues" },
      { "cours": "Ados - Adultes (+ de 14 ans)", "jour": "Mercredi", "heure_debut": "19:30", "heure_fin": "21:00", "niveau": "Tous niveaux", "lieu": "Dojo de la République - Marsillargues" },
      { "cours": "Cardio Training", "jour": "Vendredi", "heure_debut": "19:30", "heure_fin": "21:00", "niveau": "Tous niveaux", "lieu": "Dojo de la République - Marsillargues" }
    ],
    "tarifs": [
      { "categorie": "Enfants (5-8 ans)", "tarif_annuel": 200, "description": "Cours hebdomadaires", "inclus": ["Participation aux entraînements", "Examen de ceinture"] },
      { "categorie": "Enfants (8-14 ans)", "tarif_annuel": 250, "description": "Cours mercredi et vendredi", "inclus": ["Participation aux entraînements", "Examen de ceinture"] },
      { "categorie": "Ados - Adultes (+14 ans)", "tarif_annuel": 300, "description": "Cours mercredi et vendredi", "inclus": ["Participation aux entraînements", "Examen de ceinture"] }
    ],
    "notes": ["Saison 2025-2026.", "Reprise des cours : Mercredi 10 Septembre 2025.", "Seuls les adhérents avec un dossier d'inscription à jour pourront débuter les cours."]
  },
  "palmares": {
    "titre": "Palmarès",
    "description": "Les résultats de nos athlètes en compétitions.",
    "resultats": [
      { "competition": "Championnat de France Karaté Contact et Yoseikan Budo", "or": 4, "argent": 3, "bronze": 4 },
      { "competition": "Coupe de France Karaté Semi Contact / Light Contact", "or": 10, "argent": 7, "bronze": 9 },
      { "competition": "Coupe de la Ligue / Open Régional Karaté Contact", "or": 2, "argent": 8, "bronze": 3 },
      { "competition": "Open d'Occitanie", "or": 0, "argent": 2, "bronze": 0 }
    ],
    "total": { "or": 16, "argent": 20, "bronze": 16, "total": 52 },
    "formations": [
      { "grade": "1er Dan (Ceinture Noire)", "nombre": 28, "description": "Adhérents ayant obtenu leur ceinture noire 1er dan" },
      { "grade": "2ème Dan", "nombre": 12, "description": "Adhérents ayant obtenu leur ceinture noire 2ème dan" },
      { "grade": "3ème Dan", "nombre": 2, "description": "Adhérents ayant obtenu leur ceinture noire 3ème dan" },
      { "grade": "4ème Dan", "nombre": 1, "description": "Adhérent ayant obtenu sa ceinture noire 4ème dan" }
    ],
    "total_formations": 43
  },
  "photos": {
    "titre": "Galerie Photos",
    "description": "Découvrez l'ambiance du Dojo Fudoshin.",
    "categories": [ { "id": "dojo", "label": "Le Dojo" }, { "id": "stage", "label": "Stage" }, { "id": "passage-de-grade", "label": "Passage de grade" } ],
    "photos": []
  },
  "actualite": {
    "titre": "Actualités",
    "description": "Retrouvez les actualités et articles du Dojo Fudoshin.",
    "articles": []
  },
  "contact": {
    "titre": "Contact",
    "description": "Pour de plus amples informations vous pouvez nous contacter.",
    "adresse": { "rue": "Boulevard de la République", "ville": "Marsillargues", "code_postal": "34590", "pays": "France" },
    "facebook_url": "https://www.facebook.com/DojofudoshinMG/?locale=fr_FR",
    "email": "dojofudoshin@free.fr",
    "contact_personne": "Yannick",
    "telephone": "06.08.50.17.81",
    "map": { "lat": 43.66424, "lng": 4.17448, "zoom": 15 }
  },
  "inscription": {
    "titre": "Inscription",
    "description": "Saison 2025-2026.",
    "cours_essai": { "titre": "Cours d'essai", "texte": "Toute personne désirant effectuer un ou plusieurs cours d'essai devra se munir d'une attestation d'assurance (responsabilité civile)." },
    "date_inscription": { "titre": "Inscriptions 2025-2026", "date": "Dimanche 7 Septembre 2025", "lieu": "Marsillargues, plaine des sports", "horaires": "09h00 à 13h00", "detail": "Durant la journée des associations" },
    "debut_cours": { "date": "Mercredi 10 Septembre 2025", "condition": "Pour ceux qui auront déposé le dossier d'inscription complet" },
    "documents": [],
    "notes_passeport": "",
    "annexes": "",
    "procedure": []
  },
  "dojo": {
    "titre": "Le Dojo",
    "description": "Découvrez nos installations à Marsillargues.",
    "presentation": "Notre dojo est bien plus qu'un simple lieu d'entraînement.",
    "localisation": { "adresse": "Boulevard de la République, 34590 Marsillargues", "description": "Dojo de la République, situé au centre de Marsillargues.", "acces": ["Parking à proximité", "À proximité de Lunel"] },
    "equipements": [
      { "nom": "Dojo principal", "description": "Espace d'entraînement avec sol Tatami", "icon": "dojo" },
      { "nom": "Du matériel de qualité professionnelle", "description": "Équipements haut de gamme pour votre progression", "icon": "materiel" },
      { "nom": "Des enseignants qualifiés et à l'écoute", "description": "Une équipe pédagogique passionnée et disponible", "icon": "enseignants" },
      { "nom": "Vestiaires", "description": "Vestiaires avec douches", "icon": "vestiaires" }
    ],
    "photos": []
  },
  "info": {
    "titre": "Informations",
    "description": "Tout savoir sur le Dojo Fudoshin.",
    "sections": [],
    "objectifs": []
  }
};

const SECTIONS = [
  {
    id: 'club', file: 'club.json', icon: '🏟️', label: 'Le club',
    groups: [
      { title: 'Identité', fields: [
        { key: 'nom', label: 'Nom du club', type: 'text' },
        { key: 'slogan', label: 'Slogan', type: 'text', placeholder: "L'excellence par la discipline" },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Présentation', fields: [
        { key: 'presentation.titre', label: 'Titre', type: 'text' },
        { key: 'presentation.texte', label: 'Texte', type: 'textarea' },
        { key: 'presentation.source', label: 'Source', type: 'text' }
      ]},
      { title: 'Signification du nom', fields: [
        { key: 'signification.fudo', label: 'Fudo (stabilité)', type: 'text' },
        { key: 'signification.shin', label: 'Shin (esprit)', type: 'text' }
      ]},
      { title: 'Lieu', fields: [
        { key: 'lieu.titre', label: 'Titre', type: 'text' },
        { key: 'lieu.adresse', label: 'Adresse', type: 'textarea' }
      ]},
      { title: 'Affiliations', help: 'Les numéros officiels de déclaration du club.', list: 'affiliations', addLabel: 'Ajouter une affiliation', fields: [
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'numero', label: 'Numéro', type: 'text' }
      ]},
      { title: 'Disciplines', list: 'disciplines', addLabel: 'Ajouter une discipline', fields: [
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'image', label: 'Image', type: 'image' }
      ]},
      { title: 'Chiffres clés', help: "Les grands nombres avec animation de compteur sur la page d'accueil.", list: 'statistiques', addLabel: 'Ajouter un chiffre', fields: [
        { key: 'valeur', label: 'Nombre', type: 'number' },
        { key: 'suffixe', label: 'Suffixe (ex: " ans")', type: 'text' },
        { key: 'label', label: 'Texte', type: 'text' }
      ]}
    ]
  },
  {
    id: 'enseignants', file: 'enseignants.json', icon: '👨‍🏫', label: 'Les enseignants',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Enseignants', list: 'enseignants', addLabel: 'Ajouter un enseignant', fields: [
        { key: 'prenom', label: 'Prénom', type: 'text' },
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'grade', label: 'Grade', type: 'text', placeholder: '6ème Dan' },
        { key: 'titre', label: 'Fonction', type: 'text', placeholder: 'Directeur Technique' },
        { key: 'photo', label: 'Photo', type: 'image' },
        { key: 'presentation', label: 'Présentation', type: 'textarea' },
        { key: 'specialites', label: 'Spécialités (une par ligne)', type: 'stringList' },
        { key: 'diplomes', label: 'Diplômes (un par ligne)', type: 'stringList' }
      ]},
      { title: 'Assistants', list: 'assistants', addLabel: 'Ajouter un assistant', fields: [
        { key: 'prenom', label: 'Prénom', type: 'text' },
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'grade', label: 'Grade', type: 'text' },
        { key: 'role', label: 'Rôle', type: 'text' }
      ]}
    ]
  },
  {
    id: 'horaires', file: 'horaires.json', icon: '🕐', label: 'Horaires & tarifs',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Cours', list: 'horaires', addLabel: 'Ajouter un cours', fields: [
        { key: 'cours', label: 'Nom du cours', type: 'text' },
        { key: 'jour', label: 'Jour', type: 'select', options: ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'] },
        { key: 'heure_debut', label: 'Heure de début', type: 'time' },
        { key: 'heure_fin', label: 'Heure de fin', type: 'time' },
        { key: 'niveau', label: 'Niveau', type: 'text' },
        { key: 'lieu', label: 'Lieu', type: 'text' }
      ]},
      { title: 'Tarifs', list: 'tarifs', addLabel: 'Ajouter un tarif', fields: [
        { key: 'categorie', label: 'Catégorie', type: 'text' },
        { key: 'tarif_annuel', label: 'Tarif annuel (€)', type: 'number' },
        { key: 'description', label: 'Description', type: 'text' },
        { key: 'inclus', label: 'Ce qui est inclus (une par ligne)', type: 'stringList' }
      ]},
      { title: 'Notes', help: 'Une note par ligne.', stringList: 'notes', addLabel: 'Ajouter une note' }
    ]
  },
  {
    id: 'palmares', file: 'palmares.json', icon: '🏆', label: 'Palmarès',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Résultats par compétition', list: 'resultats', addLabel: 'Ajouter une compétition', fields: [
        { key: 'competition', label: 'Compétition', type: 'text' },
        { key: 'or', label: "Médailles d'or", type: 'number' },
        { key: 'argent', label: "Médailles d'argent", type: 'number' },
        { key: 'bronze', label: 'Médailles de bronze', type: 'number' }
      ]},
      { title: 'Totaux', help: 'Recalculés automatiquement à chaque enregistrement.', fields: [
        { key: 'total.or', label: 'Total or', type: 'number' },
        { key: 'total.argent', label: 'Total argent', type: 'number' },
        { key: 'total.bronze', label: 'Total bronze', type: 'number' },
        { key: 'total.total', label: 'Total médailles', type: 'number' }
      ]},
      { title: 'Formations (ceintures noires)', list: 'formations', addLabel: 'Ajouter un grade', fields: [
        { key: 'grade', label: 'Grade', type: 'text' },
        { key: 'nombre', label: 'Nombre', type: 'number' },
        { key: 'description', label: 'Description', type: 'text' }
      ]},
      { title: 'Total formations', fields: [
        { key: 'total_formations', label: 'Nombre total de ceintures noires formées', type: 'number' }
      ]}
    ]
  },
  {
    id: 'photos', file: 'photos.json', icon: '📷', label: 'Les photos',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Catégories', help: 'Les catégories utilisées pour filtrer la galerie.', list: 'categories', addLabel: 'Ajouter une catégorie', fields: [
        { key: 'id', label: 'Identifiant technique (sans espaces)', type: 'text', placeholder: 'ex: entrainement' },
        { key: 'label', label: 'Nom affiché', type: 'text', placeholder: 'ex: Entraînement' }
      ]},
      { title: 'Photos', list: 'photos', addLabel: 'Ajouter une photo', fields: [
        { key: 'src', label: 'Photo', type: 'image' },
        { key: 'alt', label: 'Description courte', type: 'text' },
        { key: 'categorie', label: 'Catégorie', type: 'text', placeholder: "id d'une catégorie ci-dessus" },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'description', label: 'Description affichée', type: 'textarea' }
      ]}
    ]
  },
  {
    id: 'actualite', file: 'actualite.json', icon: '📰', label: 'Actualités',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Articles', list: 'articles', addLabel: 'Ajouter un article', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'journal', label: 'Journal / Magazine', type: 'text' },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'type', label: 'Type', type: 'select', options: ['journal', 'magazine'] },
        { key: 'resume', label: 'Résumé', type: 'textarea' },
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'url', label: 'Lien (URL)', type: 'url' }
      ]}
    ]
  },
  {
    id: 'inscription', file: 'inscription.json', icon: '📝', label: 'Inscription',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: "Cours d'essai", fields: [
        { key: 'cours_essai.titre', label: 'Titre', type: 'text' },
        { key: 'cours_essai.texte', label: 'Texte', type: 'textarea' }
      ]},
      { title: "Date d'inscription", fields: [
        { key: 'date_inscription.titre', label: 'Titre', type: 'text' },
        { key: 'date_inscription.date', label: 'Date', type: 'text' },
        { key: 'date_inscription.lieu', label: 'Lieu', type: 'text' },
        { key: 'date_inscription.horaires', label: 'Horaires', type: 'text' },
        { key: 'date_inscription.detail', label: 'Détail', type: 'text' }
      ]},
      { title: 'Début des cours', fields: [
        { key: 'debut_cours.date', label: 'Date', type: 'text' },
        { key: 'debut_cours.condition', label: 'Condition', type: 'text' }
      ]},
      { title: 'Documents nécessaires', list: 'documents', addLabel: 'Ajouter un document', fields: [
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'description', label: 'Description', type: 'text' },
        { key: 'fichier', label: 'Fichier (chemin)', type: 'text', placeholder: 'assets/pdf/fiche.pdf' }
      ]},
      { title: 'Notes', fields: [
        { key: 'notes_passeport', label: 'Passeport FFKaraté', type: 'textarea' },
        { key: 'annexes', label: 'Annexes', type: 'textarea' }
      ]},
      { title: "Procédure d'inscription", list: 'procedure', addLabel: 'Ajouter une étape', fields: [
        { key: 'etape', label: "Numéro d'étape", type: 'number' },
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]}
    ]
  },
  {
    id: 'dojo', file: 'dojo.json', icon: '🥋', label: 'Le dojo',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'presentation', label: 'Présentation', type: 'textarea' }
      ]},
      { title: 'Localisation', fields: [
        { key: 'localisation.adresse', label: 'Adresse', type: 'textarea' },
        { key: 'localisation.description', label: 'Description', type: 'textarea' },
        { key: 'localisation.acces', label: 'Accès (un par ligne)', type: 'stringList' }
      ]},
      { title: 'Équipements', list: 'equipements', addLabel: 'Ajouter un équipement', fields: [
        { key: 'nom', label: 'Nom', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'icon', label: 'Icône', type: 'text', placeholder: 'dojo, materiel, enseignants, vestiaires' }
      ]},
      { title: 'Photos du dojo', list: 'photos', addLabel: 'Ajouter une photo', fields: [
        { key: 'src', label: 'Photo', type: 'image' },
        { key: 'alt', label: 'Description', type: 'text' }
      ]}
    ]
  },
  {
    id: 'contact', file: 'contact.json', icon: '📞', label: 'Contact',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Coordonnées', fields: [
        { key: 'adresse.rue', label: 'Rue', type: 'text' },
        { key: 'adresse.ville', label: 'Ville', type: 'text' },
        { key: 'adresse.code_postal', label: 'Code postal', type: 'text' },
        { key: 'adresse.pays', label: 'Pays', type: 'text' },
        { key: 'telephone', label: 'Téléphone', type: 'tel' },
        { key: 'email', label: 'Email', type: 'email' },
        { key: 'contact_personne', label: 'Personne de contact', type: 'text' },
        { key: 'facebook_url', label: 'Facebook (URL)', type: 'url' }
      ]},
      { title: 'Carte Google Maps', fields: [
        { key: 'map.lat', label: 'Latitude', type: 'number', step: '0.00001' },
        { key: 'map.lng', label: 'Longitude', type: 'number', step: '0.00001' },
        { key: 'map.zoom', label: 'Zoom', type: 'number' }
      ]}
    ]
  },
  {
    id: 'info', file: 'info.json', icon: 'ℹ️', label: 'Informations',
    groups: [
      { title: 'En-tête de page', fields: [
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea' }
      ]},
      { title: 'Sections', list: 'sections', addLabel: 'Ajouter une section', fields: [
        { key: 'id', label: 'Identifiant technique', type: 'text' },
        { key: 'titre', label: 'Titre', type: 'text' },
        { key: 'contenu', label: 'Contenu', type: 'textarea' }
      ]},
      { title: 'Objectifs', stringList: 'objectifs', addLabel: 'Ajouter un objectif' }
    ]
  }
];

function esc(v) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function attrVal(v) {
  return esc(v).replace(/'/g, '&#39;');
}

class AdminPanel {
  constructor() {
    this.data = {};
    this.currentSection = 'club';
    this.init();
  }

  async init() {
    await this.loadAllData();
    this.renderSidebar();
    this.renderSection(this.currentSection);
  }

  async loadAllData() {
    for (const s of SECTIONS) {
      const name = s.id;
      const saved = localStorage.getItem(`admin_${name}`);
      if (saved) {
        try {
          this.data[name] = JSON.parse(saved);
          continue;
        } catch (e) {}
      }
      const fetched = await this.tryFetch(name);
      this.data[name] = fetched || JSON.parse(JSON.stringify(DEFAULT_DATA[name] || {}));
    }
  }

  async tryFetch(name) {
    try {
      const r = await fetch(`../data/${name}.json`);
      if (!r.ok) return null;
      return await r.json();
    } catch (e) { return null; }
  }

  saveLocal(name) {
    localStorage.setItem(`admin_${name}`, JSON.stringify(this.data[name]));
  }

  async saveFile(name) {
    try {
      const r = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: `${name}.json`, data: this.data[name] })
      });
      if (!r.ok) return { ok: false, message: `Erreur serveur (${r.status})` };
      const json = await r.json();
      return { ok: true, message: json.message || 'Enregistré.' };
    } catch (e) {
      return { ok: false, message: 'Le serveur local ne gère pas la sauvegarde. Utilisez « Télécharger » puis remplacez le fichier dans data/.', detail: e.message };
    }
  }

  toast(msg, isError = false) {
    const notif = document.createElement('div');
    notif.className = 'admin-toast' + (isError ? ' admin-toast-error' : '');
    notif.innerHTML = isError ? `⚠️ ${esc(msg)}` : `✅ ${esc(msg)}`;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 4000);
  }

  renderSidebar() {
    const nav = document.getElementById('admin-nav');
    nav.innerHTML = SECTIONS.map(s => `
      <button class="admin-nav-btn ${s.id === this.currentSection ? 'active' : ''}" data-section="${s.id}">
        <span class="admin-nav-icon">${s.icon}</span>
        <span>${s.label}</span>
      </button>
    `).join('');

    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.admin-nav-btn');
      if (!btn) return;
      nav.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.currentSection = btn.dataset.section;
      this.renderSection(this.currentSection);
    });
  }

  renderSection(id) {
    const section = SECTIONS.find(s => s.id === id);
    if (!section) return;
    const main = document.getElementById('admin-content');
    const d = this.data[id];
    main.innerHTML = `
      <div class="admin-header">
        <div>
          <h2>${section.icon} ${esc(section.label)}</h2>
          <p>Modifiez le contenu, puis cliquez sur « Enregistrer » pour publier.</p>
        </div>
      </div>
      ${section.groups.map(g => this.renderGroup(section, g, d)).join('')}
      <div class="admin-actions">
        <button class="admin-btn admin-btn-primary" onclick="admin.saveSection('${section.id}')">💾 Enregistrer</button>
        <button class="admin-btn admin-btn-secondary" onclick="admin.downloadJSON('${section.id}')">⬇️ Télécharger le fichier .json</button>
        <button class="admin-btn admin-btn-ghost" onclick="admin.resetSection('${section.id}')">↩️ Réinitialiser</button>
        <p class="admin-hint">En cliquant sur « Enregistrer », le fichier <code>data/${section.file}</code> est mis à jour sur le serveur (site mis à jour). « Télécharger » vous permet de récupérer le fichier à la main.</p>
      </div>
    `;
    this.attachListEvents(section);
  }

  renderGroup(section, group, d) {
    let html = `<div class="admin-card"><h3>${esc(group.title)}</h3>`;
    if (group.help) html += `<p class="admin-help">${esc(group.help)}</p>`;

    if (group.list) {
      const list = d[group.list] || [];
      html += list.map((item, i) => `
        <div class="admin-repeater" data-list="${section.id}.${group.list}" data-index="${i}">
          <div class="admin-repeater-header">
            <div class="admin-repeater-title">
              <span class="admin-item-num">${i + 1}</span>
              <span class="admin-item-label">${this.itemLabel(group, item, i)}</span>
            </div>
            <div class="admin-repeater-actions">
              <button class="admin-btn admin-btn-icon" onclick="admin.moveItem('${section.id}','${group.list}',${i},-1)" title="Monter">↑</button>
              <button class="admin-btn admin-btn-icon" onclick="admin.moveItem('${section.id}','${group.list}',${i},1)" title="Descendre">↓</button>
              <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="admin.removeItem('${section.id}','${group.list}',${i})">Supprimer</button>
            </div>
          </div>
          ${group.fields.map(f => this.renderField(section.id, `${group.list}.${i}`, f, item)).join('')}
        </div>
      `).join('');
      if (!list.length) html += `<p class="admin-empty">Aucun élément. Cliquez sur « ${esc(group.addLabel)} » pour en ajouter un.</p>`;
      html += `<button class="admin-btn admin-btn-accent" onclick="admin.addItem('${section.id}','${group.list}')">+ ${esc(group.addLabel)}</button>`;
    } else if (group.stringList) {
      const list = d[group.stringList] || [];
      const path = `${section.id}.${group.stringList}`;
      html += `
        <div class="admin-field" data-stringlist="${path}">
          <label>${esc(group.title || group.addLabel)} (une par ligne)</label>
          <textarea class="admin-input admin-textarea" data-admin-stringlist="${path}">${esc(list.join('\n'))}</textarea>
          <p class="admin-hint">Chaque ligne correspond à un élément.</p>
        </div>
      `;
    } else {
      html += group.fields.map(f => this.renderField(section.id, f.key, f, d)).join('');
    }
    html += `</div>`;
    return html;
  }

  itemLabel(group, item, i) {
    const labelField = group.fields.find(f => f.key === 'nom' || f.key === 'titre' || f.key === 'prenom' || f.key === 'categorie' || f.key === 'competition' || f.key === 'cours' || f.key === 'grade');
    if (labelField && item[labelField.key]) return esc(String(item[labelField.key]));
    return `Élément ${i + 1}`;
  }

  renderField(sectionId, basePath, f, item) {
    const value = this.resolve(item, f.key);
    const fullPath = `${sectionId}.${basePath}.${f.key}`;
    const id = fullPath.replace(/\./g, '_');
    let input = '';
    const ph = f.placeholder ? ` placeholder="${attrVal(f.placeholder)}"` : '';
    const step = f.step ? ` step="${f.step}"` : '';

    switch (f.type) {
      case 'textarea':
        input = `<textarea id="${id}" class="admin-input admin-textarea" data-admin-field="${fullPath}"${ph}>${esc(value)}</textarea>`;
        break;
      case 'select': {
        const opts = (f.options || []).map(o => `<option value="${attrVal(o)}" ${String(value) === String(o) ? 'selected' : ''}>${esc(o)}</option>`).join('');
        input = `<select id="${id}" class="admin-input" data-admin-field="${fullPath}">${opts}</select>`;
        break;
      }
      case 'image':
        input = `<div class="admin-image-field">
          <div class="admin-image-preview">${value ? `<img src="${attrVal(this.adminPath(value))}" alt="" onerror="this.parentNode.innerHTML='<span class=admin-image-empty>Image introuvable</span>'">` : `<span class="admin-image-empty">Aucune image</span>`}</div>
          <div class="admin-image-controls">
            <input type="text" class="admin-input" data-admin-field="${fullPath}" value="${attrVal(value)}" placeholder="Chemin de l'image ou URL" ${ph}>
            <label class="admin-btn admin-btn-secondary admin-btn-sm admin-upload-btn">📁 Choisir une image<input type="file" accept="image/*" style="display:none" data-admin-upload="${fullPath}"></label>
          </div>
        </div>`;
        break;
      case 'number':
        input = `<input type="number" id="${id}" class="admin-input" data-admin-field="${fullPath}" value="${attrVal(value)}"${step}${ph}>`;
        break;
      case 'stringList':
        input = `<textarea class="admin-input admin-textarea admin-stringlist" data-admin-stringlist="${fullPath}">${esc((value || []).join('\n'))}</textarea>`;
        break;
      default:
        input = `<input type="${f.type || 'text'}" id="${id}" class="admin-input" data-admin-field="${fullPath}" value="${attrVal(value)}"${ph}>`;
    }
    return `<div class="admin-field"><label for="${id}">${esc(f.label)}</label>${input}</div>`;
  }

  adminPath(p) {
    if (/^(data:|https?:|\/)/.test(p)) return p;
    return '../' + p;
  }

  resolve(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }

  setValue(obj, path, value) {
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof o[parts[i]] !== 'object' || o[parts[i]] === null) o[parts[i]] = {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = value;
  }

  attachListEvents(section) {
    const main = document.getElementById('admin-content');
    main.querySelectorAll('[data-admin-upload]').forEach(input => {
      input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        this.uploadImage(file, (path) => {
          const fieldPath = e.target.dataset.adminUpload;
          this.setValue(this.data[section.id], fieldPath.replace(`${section.id}.`, ''), path);
          this.saveLocal(section.id);
          this.renderSection(section.id);
          this.toast('Image envoyée sur le serveur.');
        }, (err) => this.toast(err, true));
      });
    });
    main.querySelectorAll('[data-admin-field]').forEach(el => {
      el.addEventListener('input', () => {
        clearTimeout(this._t);
        this._t = setTimeout(() => this.autoSaveField(section.id, el), 400);
      });
    });
    main.querySelectorAll('[data-admin-stringlist]').forEach(el => {
      el.addEventListener('input', () => {
        clearTimeout(this._t);
        this._t = setTimeout(() => {
          const path = el.dataset.adminStringlist.replace(`${section.id}.`, '');
          this.setValue(this.data[section.id], path, el.value.split('\n').map(v => v.trim()).filter(Boolean));
          this.saveLocal(section.id);
        }, 400);
      });
    });
  }

  autoSaveField(sectionId, el) {
    const path = el.dataset.adminField.replace(`${sectionId}.`, '');
    let value = el.value;
    if (el.type === 'number') value = el.value === '' ? 0 : Number(el.value);
    this.setValue(this.data[sectionId], path, value);
    this.saveLocal(sectionId);
  }

  uploadImage(file, onSuccess, onError) {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/, '');
    const name = 'upload_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7) + '.' + (ext || 'jpg');
    fetch('/api/upload?name=' + encodeURIComponent(name), {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file
    })
      .then(async r => {
        if (!r.ok) throw new Error(`Erreur serveur (${r.status})`);
        const json = await r.json();
        if (json && json.path) onSuccess(json.path);
        else throw new Error('Réponse invalide du serveur');
      })
      .catch(err => onError('Upload impossible : ' + err.message + '. Vérifiez que le serveur local est démarré.'));
  }

  addItem(sectionId, listKey) {
    const section = SECTIONS.find(s => s.id === sectionId);
    const group = section.groups.find(g => g.list === listKey);
    const item = {};
    group.fields.forEach(f => {
      item[f.key] = f.type === 'number' ? 0 : (f.type === 'stringList' ? [] : '');
    });
    this.data[sectionId][listKey].push(item);
    this.saveLocal(sectionId);
    this.renderSection(sectionId);
  }

  moveItem(sectionId, listKey, index, dir) {
    const arr = this.data[sectionId][listKey];
    const to = index + dir;
    if (to < 0 || to >= arr.length) return;
    const tmp = arr[index];
    arr[index] = arr[to];
    arr[to] = tmp;
    this.saveLocal(sectionId);
    this.renderSection(sectionId);
  }

  removeItem(sectionId, listKey, index) {
    if (!confirm('Supprimer cet élément ?')) return;
    this.data[sectionId][listKey].splice(index, 1);
    this.saveLocal(sectionId);
    this.renderSection(sectionId);
  }

  async saveSection(sectionId) {
    const section = SECTIONS.find(s => s.id === sectionId);
    const d = this.data[sectionId];

    if (sectionId === 'palmares') {
      const t = d.resultats.reduce((acc, r) => {
        acc.or += Number(r.or) || 0;
        acc.argent += Number(r.argent) || 0;
        acc.bronze += Number(r.bronze) || 0;
        return acc;
      }, { or: 0, argent: 0, bronze: 0 });
      d.total = { ...t, total: t.or + t.argent + t.bronze };
      d.total_formations = d.formations.reduce((n, f) => n + (Number(f.nombre) || 0), 0);
    }

    const result = await this.saveFile(sectionId);
    this.saveLocal(sectionId);
    if (result.ok) {
      this.toast(`« ${section.label} » enregistré. Le site est à jour.`);
    } else {
      this.toast(`« ${section.label} » enregistré en local. ${result.message}`, !result.ok);
    }
  }

  downloadJSON(sectionId) {
    const section = SECTIONS.find(s => s.id === sectionId);
    const blob = new Blob([JSON.stringify(this.data[sectionId], null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = section.file;
    a.click();
    URL.revokeObjectURL(url);
    this.toast(`Fichier ${section.file} téléchargé. Remplacez-le dans data/ pour publier.`);
  }

  resetSection(sectionId) {
    if (!confirm('Réinitialiser cette section avec le contenu actuel du site ?')) return;
    localStorage.removeItem(`admin_${sectionId}`);
    this.data[sectionId] = JSON.parse(JSON.stringify(DEFAULT_DATA[sectionId] || {}));
    this.tryFetch(sectionId).then(fetched => {
      if (fetched) this.data[sectionId] = fetched;
      this.renderSection(sectionId);
      this.toast('Section réinitialisée.');
    });
  }
}

let admin;
document.addEventListener('DOMContentLoaded', () => {
  admin = new AdminPanel();
});
