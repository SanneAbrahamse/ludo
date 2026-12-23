/* Teksten. Nederlands is de brontaal; hier staat per zin de Engelse vertaling.
 * T('Zin met {naam}', { naam: 'Anna' }) geeft de tekst in de gekozen taal. */
(function () {
  'use strict';
  const EN = {
    // schermen
    'Hoe heet je?': 'What is your name?', 'Bijvoorbeeld Sanne': 'For example Sanne', 'Liever iets anders': 'Do something else',
    'Nieuw spel met vrienden': 'New game with friends', 'Spelcode': 'Game code', 'Meedoen': 'Join', 'Tegen de computer': 'Play the computer',
    'Speluitleg': 'How to play', 'Verbinden met spel': 'Connecting to game', 'Even geduld.': 'One moment.', 'Terug': 'Back',
    'Laat anderen meedoen met deze code of link': 'Invite others with this code or link', 'Deel link': 'Share link', 'Start het spel': 'Start game',
    'Verlaten': 'Leave', 'Nog een keer': 'Play again', 'Annuleren': 'Cancel', 'Begrepen': 'Got it', 'Spel verlaten': 'Leave game', 'Geluid': 'Sound',
    'Speelbord': 'Game board',
    // speluitleg
    'Het doel': 'The goal', 'Breng als eerste je vier ridders het bord rond en naar de kroon. Daar moet je precies uitkomen.': 'Be the first to bring your four knights around the board and to the crown. You need the exact roll to get there.',
    'Gooien': 'Rolling', 'Klik in je beurt op je dobbelsteen. Heb je geen of maar één ridder op het bord, dan rolt hij vanzelf.': 'Click your die when it is your turn. With no knights or just one on the board, it rolls by itself.',
    'Opzetten': 'Leaving the castle', 'Met een 6 mag je een ridder uit je kasteel halen, of met een andere ridder lopen. Heb je niemand op het bord, dan mag je tot drie keer gooien.': 'With a 6 you can bring a knight out of your castle, or move another knight. With nobody on the board, you get up to three rolls.',
    'Slaan': 'Capturing', 'Kom je op het veld van een ander? Dan moet die terug naar het kasteel. Staan er meer ridders van die speler, dan gaan ze allemaal.': 'Land on another player and that knight goes back to its castle. If several of their knights stand there, they all go.',
    'Veilig': 'Safe', 'Op een veld met een schild kan niemand je slaan. Ook alle startvelden zijn veilig.': 'Nobody can capture you on a space with a shield. All starting spaces are safe too.',
    'Nog een beurt': 'Roll again', 'Na een 6 mag je nog een keer gooien, en ook als je iemand hebt geslagen.': 'You roll again after a 6, and also after capturing someone.',
    // meldingen
    'Geluid uitzetten': 'Turn sound off', 'Geluid aanzetten': 'Turn sound on',
    'Vul eerst je naam in.': 'Enter your name first.', 'Vul de code van vijf tekens in.': 'Enter the five-character code.',
    'De spelleider heeft het spel gestopt.': 'The host has ended the game.', 'Meedoen met spel {code}': 'Join game {code}',
    'Geen zet mogelijk. Wel nog een keer gooien.': 'No move possible, but you roll again.', 'Geen 6. Je mag nog een keer.': 'Not a 6. Try again.', 'Geen zet mogelijk.': 'No move possible.',
    'Je spiest {wie} aan de speer!': 'You skewer {wie}!', '{doe} spiest {wie} aan de speer!': '{doe} skewers {wie}!',
    'Je trapt {wie} het water in!': 'You kick {wie} into the water!', '{doe} trapt {wie} het water in!': '{doe} kicks {wie} into the water!',
    'Je slaat {wie} de lucht in!': 'You knock {wie} sky-high!', '{doe} slaat {wie} de lucht in!': '{doe} knocks {wie} sky-high!',
    'Je plet {wie} als een pannenkoek!': 'You squash {wie} like a pancake!', '{doe} plet {wie} als een pannenkoek!': '{doe} squashes {wie} like a pancake!',
    'jou': 'you', 'Al je ridders zijn binnen!': 'All your knights are home!', '{naam} heeft alle ridders binnen.': '{naam} has all knights home.',
    'Gooi de dobbelsteen': 'Roll the die', 'Dobbelsteen van {naam}: {n}': 'Die of {naam}: {n}', 'Ridder {n} verzetten': 'Move knight {n}',
    'Wil je de plek van {naam} overnemen?': 'Do you want to take over from {naam}?', 'Overnemen': 'Take over',
    'Verbinding kwijt. We proberen het opnieuw.': 'Connection lost. Trying again.', 'De spelleider is even weg. Het spel gaat verder zodra die terug is.': 'The host is away. The game continues when they are back.',
    'Jij bent. De dobbelsteen rolt vanzelf': 'Your turn. The die rolls by itself', 'Gooi nog een keer': 'Roll again', 'Jij bent. Klik op je dobbelsteen': 'Your turn. Click your die', 'Kies een ridder': 'Choose a knight',
    'Je kijkt mee. Tik op een computer om mee te spelen.': 'You are watching. Tap a computer to join in.', 'Je kijkt mee.': 'You are watching.', '{naam} is aan de beurt': "{naam}'s turn",
    'jij': 'you', 'Leeg': 'Empty', 'Verwijder': 'Remove', 'Maak leeg': 'Leave empty', 'Computer erbij': 'Add computer',
    'Verbinding maken…': 'Connecting…', 'Wie de link opent, neemt de plek van een computer in. Laat dit tabblad open: jouw browser leidt het spel.': 'Anyone who opens the link takes the place of a computer. Keep this tab open: your browser runs the game.',
    'Er is geen plek vrij. Je kunt wel meekijken.': 'There is no free place, but you can watch.', 'Wachten tot {naam} start.': 'Waiting for {naam} to start.', 'de spelleider': 'the host',
    'Je hebt gewonnen!': 'You won!', '{naam} wint!': '{naam} wins!', 'Wachten tot de spelleider een nieuw spel start.': 'Waiting for the host to start a new game.',
    'Doe je mee met Ludo? Code {code}': 'Want to play Ludo? Code {code}', 'Link gekopieerd.': 'Link copied.',
    'Als jij weggaat, stopt het spel voor iedereen.': 'If you leave, the game ends for everyone.', 'Spel stoppen': 'End game', 'Wil je dit spel verlaten?': 'Do you want to leave this game?',
    'Nog geen spel gevonden. Klopt de code, en heeft de spelleider het spel open?': 'No game found yet. Is the code right, and does the host have the game open?', 'Geen verbinding met de server. Controleer je internet.': 'No connection to the server. Check your internet.'
  };
  let lang = 'nl';
  window.T = (s, v = {}) => {
    if (lang === 'en' && !(s in EN)) console.error('Vertaling ontbreekt: ' + s);
    return (lang === 'en' && EN[s] || s).replace(/\{(\w+)\}/g, (_, k) => v[k]);
  };

  // Vaste teksten uit index.html onthouden, zodat wisselen heen en weer kan
  const fixed = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, s = n.data.trim();
    if (s && s !== 'Ludo' && n.parentNode.nodeName !== 'SCRIPT') { const [a, b] = n.data.split(s); fixed.push(() => { n.data = a + T(s) + b; }); }
  }
  for (const k of ['placeholder', 'aria-label']) document.querySelectorAll(`[${k}]:not([data-lang])`).forEach(e => { const s = e.getAttribute(k); fixed.push(() => e.setAttribute(k, T(s))); });

  window.Lang = { get: () => lang, set(l) { lang = l === 'en' ? 'en' : 'nl'; document.documentElement.lang = lang; fixed.forEach(f => f()); } };
})();
