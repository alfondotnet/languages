// English → French course content.
//
// Item fields:
//   id      unique id (stable — progress is stored against it)
//   en      English meaning, spoken by the narrator
//   fr      French phrase
//   build   optional backward build-up, short → long (each piece is repeated)
//   tip     optional pronunciation / grammar tip read by the narrator
//   prompt  optional situational cue used for some recalls ("Ask the waiter…")
//   try     true → learner is asked to construct it BEFORE hearing it
//           (use for phrases made of already-taught parts)
//
// Dialogue lines: [voice (1 = male, 2 = female), French, English]

export const course = {
  id: 'en-fr',
  title: 'French',
  flag: '🇫🇷',
  native: { lang: 'en-US', name: 'English' },
  target: { lang: 'fr-FR', name: 'French' },
  lessons: [
    {
      title: 'Excuse me, do you understand English?',
      summary: 'Getting someone’s attention and talking about understanding.',
      dialogue: [
        [1, 'Pardon, madame. Vous comprenez l’anglais ?', 'Excuse me, ma’am. Do you understand English?'],
        [2, 'Non, monsieur. Je ne comprends pas l’anglais.', 'No, sir. I don’t understand English.'],
        [2, 'Vous comprenez le français ?', 'Do you understand French?'],
        [1, 'Oui, un peu. Je comprends un peu le français.', 'Yes, a little. I understand a little French.'],
      ],
      items: [
        { id: 'pardon', en: 'Excuse me', fr: 'Pardon', tip: 'The final “n” isn’t really pronounced — it just makes the vowel nasal. Pardon.' },
        { id: 'madame', en: 'ma’am', fr: 'Madame' },
        { id: 'monsieur', en: 'sir', fr: 'Monsieur', tip: 'The spelling hides the sound: it’s close to “muh-syuh”.' },
        { id: 'pardon-madame', en: 'Excuse me, ma’am', fr: 'Pardon, madame', try: true, prompt: 'Get the attention of a woman.' },
        { id: 'vous-comprenez', en: 'you understand', fr: 'Vous comprenez', build: ['comprenez', 'Vous comprenez'] },
        { id: 'vous-comprenez-anglais', en: 'Do you understand English?', fr: 'Vous comprenez l’anglais ?', build: ['l’anglais', 'comprenez l’anglais', 'Vous comprenez l’anglais ?'], tip: 'In everyday French, you can turn a statement into a question just by raising your voice at the end.', prompt: 'Ask the woman if she understands English.' },
        { id: 'je-comprends', en: 'I understand', fr: 'Je comprends', build: ['comprends', 'Je comprends'] },
        { id: 'je-ne-comprends-pas', en: 'I don’t understand', fr: 'Je ne comprends pas', build: ['pas', 'comprends pas', 'ne comprends pas', 'Je ne comprends pas'], tip: 'To say “not”, French wraps the verb: ne … pas.' },
        { id: 'oui', en: 'Yes', fr: 'Oui' },
        { id: 'non', en: 'No', fr: 'Non' },
        { id: 'le-francais', en: 'French — the language', fr: 'le français' },
        { id: 'un-peu', en: 'a little', fr: 'un peu' },
        { id: 'je-comprends-un-peu', en: 'I understand a little French', fr: 'Je comprends un peu le français', build: ['le français', 'un peu le français', 'Je comprends un peu le français'], try: true },
        { id: 'je-ne-comprends-pas-anglais', en: 'I don’t understand English', fr: 'Je ne comprends pas l’anglais', try: true, prompt: 'Tell someone you don’t understand English.' },
      ],
    },
    {
      title: 'Hello, how are you?',
      summary: 'Greetings, politeness and saying goodbye.',
      dialogue: [
        [1, 'Bonjour, madame.', 'Hello, ma’am.'],
        [2, 'Bonjour, monsieur. Comment allez-vous ?', 'Hello, sir. How are you?'],
        [1, 'Je vais bien, merci. Et vous ?', 'I’m well, thank you. And you?'],
        [2, 'Très bien, merci.', 'Very well, thanks.'],
        [1, 'Au revoir, madame.', 'Goodbye, ma’am.'],
        [2, 'Au revoir, monsieur.', 'Goodbye, sir.'],
      ],
      items: [
        { id: 'bonjour', en: 'Hello', fr: 'Bonjour', tip: 'Bonjour works all day long, until the evening.' },
        { id: 'bonjour-monsieur', en: 'Hello, sir', fr: 'Bonjour, monsieur', try: true, prompt: 'Greet a man politely.' },
        { id: 'bonsoir', en: 'Good evening', fr: 'Bonsoir' },
        { id: 'comment-allez-vous', en: 'How are you?', fr: 'Comment allez-vous ?', build: ['allez-vous ?', 'Comment allez-vous ?'], tip: 'The “t” of comment links into allez: commen-tallez-vous.' },
        { id: 'je-vais-bien', en: 'I’m doing well', fr: 'Je vais bien', build: ['bien', 'vais bien', 'Je vais bien'] },
        { id: 'merci', en: 'Thank you', fr: 'Merci' },
        { id: 'je-vais-bien-merci', en: 'I’m doing well, thank you', fr: 'Je vais bien, merci', try: true },
        { id: 'et-vous', en: 'And you?', fr: 'Et vous ?', tip: 'The “t” in “et” is always silent.' },
        { id: 'tres-bien', en: 'Very well', fr: 'Très bien' },
        { id: 'merci-beaucoup', en: 'Thank you very much', fr: 'Merci beaucoup', build: ['beaucoup', 'Merci beaucoup'] },
        { id: 'de-rien', en: 'You’re welcome', fr: 'De rien' },
        { id: 's-il-vous-plait', en: 'Please', fr: 'S’il vous plaît', build: ['plaît', 'vous plaît', 'S’il vous plaît'] },
        { id: 'au-revoir', en: 'Goodbye', fr: 'Au revoir', build: ['revoir', 'Au revoir'] },
      ],
    },
    {
      title: 'What’s your name?',
      summary: 'Introducing yourself and talking about speaking French.',
      dialogue: [
        [1, 'Bonjour. Comment vous appelez-vous ?', 'Hello. What’s your name?'],
        [2, 'Je m’appelle Claire. Et vous ?', 'My name is Claire. And you?'],
        [1, 'Je m’appelle Marc. Enchanté.', 'My name is Marc. Nice to meet you.'],
        [2, 'Enchantée. Vous parlez anglais ?', 'Nice to meet you. Do you speak English?'],
        [1, 'Oui. Je parle un peu français, mais pas très bien.', 'Yes. I speak a little French, but not very well.'],
        [2, 'Mais si, vous parlez bien !', 'Oh yes you do, you speak well!'],
      ],
      items: [
        { id: 'comment-vous-appelez-vous', en: 'What’s your name?', fr: 'Comment vous appelez-vous ?', build: ['appelez-vous ?', 'vous appelez-vous ?', 'Comment vous appelez-vous ?'], tip: 'Literally: “How do you call yourself?”', prompt: 'Ask someone their name.' },
        { id: 'je-m-appelle', en: 'My name is…', fr: 'Je m’appelle', build: ['appelle', 'm’appelle', 'Je m’appelle'], tip: 'After this, just say your own name.' },
        { id: 'enchante', en: 'Nice to meet you', fr: 'Enchanté', tip: 'A woman writes it enchantée — it sounds exactly the same.' },
        { id: 'vous-parlez-anglais', en: 'Do you speak English?', fr: 'Vous parlez anglais ?', build: ['anglais ?', 'parlez anglais ?', 'Vous parlez anglais ?'] },
        { id: 'je-parle', en: 'I speak', fr: 'Je parle' },
        { id: 'je-parle-un-peu-francais', en: 'I speak a little French', fr: 'Je parle un peu français', build: ['français', 'un peu français', 'Je parle un peu français'], try: true },
        { id: 'mais', en: 'but', fr: 'mais' },
        { id: 'pas-tres-bien', en: 'not very well', fr: 'pas très bien', try: true },
        { id: 'plus-lentement', en: 'more slowly', fr: 'plus lentement', build: ['lentement', 'plus lentement'] },
        { id: 'parlez-plus-lentement', en: 'Speak more slowly, please', fr: 'Parlez plus lentement, s’il vous plaît', build: ['plus lentement', 'Parlez plus lentement', 'Parlez plus lentement, s’il vous plaît'], prompt: 'Ask someone to slow down.' },
        { id: 'vous-pouvez-repeter', en: 'Can you repeat that?', fr: 'Vous pouvez répéter ?', build: ['répéter ?', 'pouvez répéter ?', 'Vous pouvez répéter ?'] },
        { id: 'comment-dit-on', en: 'How do you say that in French?', fr: 'Comment dit-on ça en français ?', build: ['en français ?', 'ça en français ?', 'dit-on ça en français ?', 'Comment dit-on ça en français ?'] },
      ],
    },
    {
      title: 'At the café',
      summary: 'Ordering something to eat and drink, and paying.',
      dialogue: [
        [1, 'Bonjour, madame. Qu’est-ce que vous voulez ?', 'Hello, ma’am. What would you like?'],
        [2, 'Je voudrais un café, s’il vous plaît. Et quelque chose à manger.', 'I’d like a coffee, please. And something to eat.'],
        [1, 'Un croissant ?', 'A croissant?'],
        [2, 'Oui, merci. C’est combien ?', 'Yes, thanks. How much is it?'],
        [1, 'Cinq euros, madame.', 'Five euros, ma’am.'],
      ],
      items: [
        { id: 'je-voudrais', en: 'I would like', fr: 'Je voudrais', build: ['voudrais', 'Je voudrais'] },
        { id: 'un-cafe', en: 'a coffee', fr: 'un café' },
        { id: 'je-voudrais-un-cafe', en: 'I’d like a coffee, please', fr: 'Je voudrais un café, s’il vous plaît', try: true, prompt: 'Order a coffee, politely.' },
        { id: 'un-the', en: 'a tea', fr: 'un thé', tip: 'The “h” is silent: un thé.' },
        { id: 'de-l-eau', en: 'some water', fr: 'de l’eau', build: ['l’eau', 'de l’eau'] },
        { id: 'qu-est-ce-que-vous-voulez', en: 'What do you want?', fr: 'Qu’est-ce que vous voulez ?', build: ['voulez ?', 'vous voulez ?', 'que vous voulez ?', 'Qu’est-ce que vous voulez ?'] },
        { id: 'quelque-chose', en: 'something', fr: 'quelque chose', build: ['chose', 'quelque chose'] },
        { id: 'quelque-chose-a-boire', en: 'something to drink', fr: 'quelque chose à boire', build: ['à boire', 'quelque chose à boire'] },
        { id: 'quelque-chose-a-manger', en: 'something to eat', fr: 'quelque chose à manger', build: ['à manger', 'quelque chose à manger'] },
        { id: 'je-voudrais-manger', en: 'I’d like something to eat', fr: 'Je voudrais quelque chose à manger', try: true },
        { id: 'c-est-combien', en: 'How much is it?', fr: 'C’est combien ?', build: ['combien ?', 'C’est combien ?'] },
        { id: 'l-addition', en: 'The check, please', fr: 'L’addition, s’il vous plaît', build: ['l’addition', 'L’addition, s’il vous plaît'], prompt: 'Ask the waiter for the check.' },
      ],
    },
    {
      title: 'Where is the station?',
      summary: 'Asking for and understanding directions.',
      dialogue: [
        [2, 'Pardon, monsieur. Où est la gare ?', 'Excuse me, sir. Where is the station?'],
        [1, 'La gare ? C’est à droite, puis tout droit.', 'The station? It’s on the right, then straight ahead.'],
        [2, 'C’est loin ?', 'Is it far?'],
        [1, 'Non, ce n’est pas loin.', 'No, it’s not far.'],
        [2, 'Merci beaucoup.', 'Thank you very much.'],
        [1, 'De rien.', 'You’re welcome.'],
      ],
      items: [
        { id: 'ou-est', en: 'Where is…?', fr: 'Où est… ?', tip: 'Où and est blend together: “oo-eh”.' },
        { id: 'la-gare', en: 'the train station', fr: 'la gare' },
        { id: 'ou-est-la-gare', en: 'Where is the train station?', fr: 'Où est la gare ?', try: true },
        { id: 'l-hotel', en: 'the hotel', fr: 'l’hôtel' },
        { id: 'ou-est-l-hotel', en: 'Where is the hotel?', fr: 'Où est l’hôtel ?', try: true, prompt: 'You’re lost. Ask where the hotel is.' },
        { id: 'c-est-ici', en: 'It’s here', fr: 'C’est ici' },
        { id: 'c-est-la-bas', en: 'It’s over there', fr: 'C’est là-bas', build: ['là-bas', 'C’est là-bas'] },
        { id: 'a-gauche', en: 'on the left', fr: 'à gauche' },
        { id: 'a-droite', en: 'on the right', fr: 'à droite' },
        { id: 'tout-droit', en: 'straight ahead', fr: 'tout droit' },
        { id: 'puis', en: 'then', fr: 'puis' },
        { id: 'c-est-loin', en: 'Is it far?', fr: 'C’est loin ?' },
        { id: 'ce-n-est-pas-loin', en: 'It’s not far', fr: 'Ce n’est pas loin', build: ['pas loin', 'n’est pas loin', 'Ce n’est pas loin'] },
        { id: 'il-y-a-un-cafe', en: 'Is there a café near here?', fr: 'Il y a un café près d’ici ?', build: ['près d’ici ?', 'un café près d’ici ?', 'Il y a un café près d’ici ?'] },
      ],
    },
    {
      title: 'Numbers and money',
      summary: 'Counting from one to ten and paying for things.',
      dialogue: [
        [2, 'C’est combien, le café ?', 'How much is the coffee?'],
        [1, 'Deux euros.', 'Two euros.'],
        [2, 'Et le croissant ?', 'And the croissant?'],
        [1, 'Un euro. Ça fait trois euros.', 'One euro. That comes to three euros.'],
        [2, 'Voilà. Merci !', 'Here you go. Thanks!'],
      ],
      items: [
        { id: 'un', en: 'one', fr: 'un' },
        { id: 'deux', en: 'two', fr: 'deux' },
        { id: 'trois', en: 'three', fr: 'trois' },
        { id: 'quatre', en: 'four', fr: 'quatre' },
        { id: 'cinq', en: 'five', fr: 'cinq' },
        { id: 'six', en: 'six', fr: 'six', tip: 'On its own, six sounds like “seess”.' },
        { id: 'sept', en: 'seven', fr: 'sept', tip: 'The “p” is silent: “set”.' },
        { id: 'huit', en: 'eight', fr: 'huit' },
        { id: 'neuf', en: 'nine', fr: 'neuf' },
        { id: 'dix', en: 'ten', fr: 'dix', tip: 'On its own, dix sounds like “deess”.' },
        { id: 'deux-euros', en: 'two euros', fr: 'deux euros', tip: 'Listen to the link: deu-zeuros.' },
        { id: 'ca-fait', en: 'That comes to ten euros', fr: 'Ça fait dix euros', build: ['dix euros', 'fait dix euros', 'Ça fait dix euros'] },
        { id: 'voila', en: 'Here you go', fr: 'Voilà' },
      ],
    },
    {
      title: 'What time is it?',
      summary: 'Telling time and talking about today and tomorrow.',
      dialogue: [
        [1, 'Pardon, quelle heure est-il ?', 'Excuse me, what time is it?'],
        [2, 'Il est trois heures.', 'It’s three o’clock.'],
        [1, 'Merci. Le train est à quelle heure ?', 'Thanks. What time is the train?'],
        [2, 'À huit heures, ce soir.', 'At eight o’clock, this evening.'],
      ],
      items: [
        { id: 'quelle-heure-est-il', en: 'What time is it?', fr: 'Quelle heure est-il ?', build: ['est-il ?', 'heure est-il ?', 'Quelle heure est-il ?'] },
        { id: 'il-est-une-heure', en: 'It’s one o’clock', fr: 'Il est une heure', build: ['une heure', 'Il est une heure'] },
        { id: 'il-est-deux-heures', en: 'It’s two o’clock', fr: 'Il est deux heures', try: true },
        { id: 'il-est-trois-heures', en: 'It’s three o’clock', fr: 'Il est trois heures', try: true },
        { id: 'maintenant', en: 'now', fr: 'maintenant', build: ['tenant', 'maintenant'] },
        { id: 'aujourd-hui', en: 'today', fr: 'aujourd’hui', build: ['d’hui', 'aujourd’hui'] },
        { id: 'demain', en: 'tomorrow', fr: 'demain' },
        { id: 'ce-soir', en: 'this evening', fr: 'ce soir' },
        { id: 'a-quelle-heure', en: 'At what time?', fr: 'À quelle heure ?', build: ['heure ?', 'quelle heure ?', 'À quelle heure ?'] },
        { id: 'a-huit-heures', en: 'at eight o’clock', fr: 'à huit heures', try: true },
        { id: 'plus-tard', en: 'later', fr: 'plus tard', tip: 'The “d” is silent: plus tar.' },
      ],
    },
    {
      title: 'Making plans',
      summary: 'Where you’re going, inviting someone, and accepting or declining.',
      dialogue: [
        [1, 'Où allez-vous ?', 'Where are you going?'],
        [2, 'Je vais à Paris. Et vous ?', 'I’m going to Paris. And you?'],
        [1, 'Moi aussi ! Vous voulez manger avec moi, ce soir ?', 'Me too! Do you want to eat with me this evening?'],
        [2, 'Ce soir, je ne peux pas. Peut-être demain ?', 'This evening I can’t. Maybe tomorrow?'],
        [1, 'D’accord. À demain !', 'OK. See you tomorrow!'],
      ],
      items: [
        { id: 'ou-allez-vous', en: 'Where are you going?', fr: 'Où allez-vous ?', build: ['allez-vous ?', 'Où allez-vous ?'] },
        { id: 'je-vais-a-paris', en: 'I’m going to Paris', fr: 'Je vais à Paris', build: ['à Paris', 'vais à Paris', 'Je vais à Paris'], tip: 'The “s” of Paris is silent.' },
        { id: 'moi-aussi', en: 'Me too', fr: 'Moi aussi' },
        { id: 'vous-voulez-manger', en: 'Do you want to eat?', fr: 'Vous voulez manger ?', build: ['manger ?', 'voulez manger ?', 'Vous voulez manger ?'] },
        { id: 'avec-moi', en: 'with me', fr: 'avec moi' },
        { id: 'vous-voulez-manger-avec-moi', en: 'Do you want to eat with me?', fr: 'Vous voulez manger avec moi ?', try: true, prompt: 'Invite the woman to eat with you.' },
        { id: 'avec-plaisir', en: 'With pleasure', fr: 'Avec plaisir' },
        { id: 'je-ne-peux-pas', en: 'I can’t', fr: 'Je ne peux pas', build: ['pas', 'peux pas', 'ne peux pas', 'Je ne peux pas'] },
        { id: 'peut-etre', en: 'maybe', fr: 'peut-être' },
        { id: 'peut-etre-demain', en: 'Maybe tomorrow', fr: 'Peut-être demain', try: true },
        { id: 'd-accord', en: 'OK, agreed', fr: 'D’accord' },
        { id: 'a-demain', en: 'See you tomorrow', fr: 'À demain' },
      ],
    },
    {
      title: 'At the restaurant',
      summary: 'Getting a table, ordering a meal and complimenting the food.',
      dialogue: [
        [1, 'Bonsoir. Une table pour deux ?', 'Good evening. A table for two?'],
        [2, 'Oui, s’il vous plaît.', 'Yes, please.'],
        [1, 'Voilà la carte. Vous avez choisi ?', 'Here’s the menu. Are you ready to order?'],
        [2, 'Oui. Je vais prendre le poisson, et du vin blanc.', 'Yes. I’ll have the fish, and some white wine.'],
        [1, 'Très bien, madame.', 'Very good, ma’am.'],
        [2, 'C’était délicieux. L’addition, s’il vous plaît.', 'That was delicious. The check, please.'],
      ],
      items: [
        { id: 'une-table-pour-deux', en: 'A table for two', fr: 'Une table pour deux', build: ['pour deux', 'table pour deux', 'Une table pour deux'] },
        { id: 'la-carte', en: 'The menu, please', fr: 'La carte, s’il vous plaît', build: ['la carte', 'La carte, s’il vous plaît'], tip: 'In a restaurant, “la carte” is the menu. “Le menu” usually means a set meal.' },
        { id: 'vous-avez-choisi', en: 'Are you ready to order?', fr: 'Vous avez choisi ?', build: ['choisi ?', 'avez choisi ?', 'Vous avez choisi ?'], tip: 'Literally: “Have you chosen?”' },
        { id: 'je-vais-prendre', en: 'I’ll have…', fr: 'Je vais prendre', build: ['prendre', 'vais prendre', 'Je vais prendre'] },
        { id: 'le-poulet', en: 'the chicken', fr: 'le poulet' },
        { id: 'le-poisson', en: 'the fish', fr: 'le poisson', tip: 'Careful: poisson, with a soft “s”, is fish. Poison, with a “z” sound, is poison!' },
        { id: 'je-vais-prendre-le-poulet', en: 'I’ll have the chicken', fr: 'Je vais prendre le poulet', try: true, prompt: 'Order the chicken.' },
        { id: 'du-vin', en: 'some wine', fr: 'du vin' },
        { id: 'du-vin-rouge', en: 'some red wine', fr: 'du vin rouge' },
        { id: 'du-vin-blanc', en: 'some white wine', fr: 'du vin blanc' },
        { id: 'c-etait-delicieux', en: 'It was delicious', fr: 'C’était délicieux', build: ['délicieux', 'C’était délicieux'] },
      ],
    },
    {
      title: 'At the hotel and the shops',
      summary: 'Checking in, finding things and buying them.',
      dialogue: [
        [2, 'Bonjour. J’ai une réservation pour deux nuits.', 'Hello. I have a reservation for two nights.'],
        [1, 'Comment vous appelez-vous ?', 'What’s your name?'],
        [2, 'Je m’appelle Claire Martin.', 'My name is Claire Martin.'],
        [1, 'Très bien. Voilà la clé. Bonne journée !', 'Very good. Here’s the key. Have a nice day!'],
      ],
      items: [
        { id: 'j-ai-une-reservation', en: 'I have a reservation', fr: 'J’ai une réservation', build: ['réservation', 'une réservation', 'J’ai une réservation'] },
        { id: 'une-chambre', en: 'a room', fr: 'une chambre' },
        { id: 'pour-une-nuit', en: 'for one night', fr: 'pour une nuit', build: ['une nuit', 'pour une nuit'] },
        { id: 'pour-deux-nuits', en: 'for two nights', fr: 'pour deux nuits', try: true },
        { id: 'je-voudrais-une-chambre', en: 'I’d like a room for one night', fr: 'Je voudrais une chambre pour une nuit', try: true, prompt: 'Ask the receptionist for a room for one night.' },
        { id: 'la-cle', en: 'the key', fr: 'la clé' },
        { id: 'je-cherche', en: 'I’m looking for…', fr: 'Je cherche', build: ['cherche', 'Je cherche'] },
        { id: 'je-cherche-une-pharmacie', en: 'I’m looking for a pharmacy', fr: 'Je cherche une pharmacie', build: ['une pharmacie', 'Je cherche une pharmacie'] },
        { id: 'vous-avez', en: 'Do you have…?', fr: 'Vous avez… ?' },
        { id: 'c-est-trop-cher', en: 'It’s too expensive', fr: 'C’est trop cher', build: ['trop cher', 'C’est trop cher'] },
        { id: 'je-le-prends', en: 'I’ll take it', fr: 'Je le prends', build: ['prends', 'le prends', 'Je le prends'] },
        { id: 'bonne-journee', en: 'Have a nice day', fr: 'Bonne journée', build: ['journée', 'Bonne journée'] },
      ],
    },
  ],
};

// Give every item a globally-unique id, prefixed with its lesson.
course.lessons.forEach((lesson, i) => {
  lesson.number = i + 1;
  lesson.items.forEach((item) => {
    item.id = `${course.id}.${item.id}`;
    item.lesson = i + 1;
  });
});

export const itemsById = Object.fromEntries(
  course.lessons.flatMap((l) => l.items.map((it) => [it.id, it]))
);
