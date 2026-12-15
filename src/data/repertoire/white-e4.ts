import type { OpeningSource } from '../types';

// Annotation syntax inside { }:  why-text | plan: what to do next | arrow: c4f7 red | trap: trap-id
// A plan is required wherever it is the learner's move next. Variations go in ( ).
// Every line below was checked with chess.js (legality) and Stockfish (scripts/sanity-engine-report.ts).

export const whiteE4: OpeningSource[] = [
  {
    id: 'italian-giuoco-piano',
    name: 'Italian Game: Giuoco Piano',
    eco: 'C54',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'A classic first opening for White. You develop fast, aim your bishop at f7 and build a strong centre with c3 and d3. It teaches the basics: control the centre, castle early, bring every piece into play.',
    keyIdeas: [
      "Your bishop on c4 eyes f7, the weakest square near Black's king.",
      'Castle by move 6 so your king is safe and your rook is active.',
      'Play c3 and d3 for a solid centre, then slowly improve your pieces.',
    ],
    pawnStructureNote:
      'Your pawns on e4, d3 and c3 form a solid chain. Black has e5 and d6. Neither side has a weak pawn, so the game is decided by piece play.',
    commonMistakes: [
      'Moving the same piece twice early instead of developing a new one.',
      'Forgetting to guard e4 after Black plays ...Nf6.',
      'Trading your good bishop on c4 for a knight without a reason.',
    ],
    traps: ['legal-mate'],
    aliases: ['Italian Game', 'Giuoco Piano', 'Italian Opening', 'Giuoco Pianissimo'],
    line: `
1. e4 {You take the centre and open lines for your bishop and queen.}
1... e5 {Black copies you and fights for the centre. | plan: Develop a knight so it attacks the e5 pawn.}
2. Nf3 {Develops a piece and attacks e5 at the same time.}
2... Nc6 {Black defends e5 with a knight. This is by far the most common reply. | plan: Place your bishop on c4, where it points at f7.}
(2... d6 {The Philidor Defense. Black defends e5 with a pawn. | plan: Develop with Bc4. If Black pins your knight with ...Bg4, remember Legal's Mate.}
3. Bc4 {Develops and eyes f7. | arrow: c4f7 red}
3... Bg4 {Black pins your knight. This is a typical mistake. | plan: Develop with Nc3. If Black plays ...g6?, you have a famous trick.}
4. Nc3 {Develops and adds pressure to the centre.}
4... g6 {Black attacks nothing and weakens f7. This is a mistake. | plan: Play Nxe5! It offers your queen on purpose. | trap: legal-mate}
5. Nxe5 {A big queen sacrifice!}
5... Bxd1 {Black takes the queen. | plan: Play Bxf7+. The king has to move.}
6. Bxf7+ {Check! The king has to go to e7.}
6... Ke7 {The only move. | plan: Checkmate with Nd5#.}
7. Nd5# {Checkmate! Three minor pieces deliver it.})
3. Bc4 {The Italian bishop eyes f7. At the start only the king guards that square. | arrow: c4f7 red}
3... Bc5 {Black mirrors you. This is the Giuoco Piano, Italian for "quiet game". | plan: Play c3 to prepare d4 and build a strong pawn centre.}
(3... Nf6 {Black attacks e4 straight away. This is the Two Knights Defense. | plan: Stay calm with d3. It guards e4 and opens your c1 bishop.}
4. d3 {A quiet move that defends e4.}
4... Be7 {A solid setup for Black. | plan: Castle, then develop your queen's knight with Nc3.}
5. O-O {Castling early keeps your king safe.})
(3... Be7 {A modest reply that avoids early tactics. | plan: Develop with d3 and Nc3, then castle.}
4. d3 {Solid, and it prepares to develop your c1 bishop.}
4... Nf6 {Black develops and attacks e4. | plan: You already defend e4 with d3. Castle next.}
5. O-O {Your king is safe and the game is balanced.})
4. c3 {Prepares d4. If Black lets you, you will own the centre. | arrow: d2d4 green}
4... Nf6 {Black develops and attacks the e4 pawn. | plan: Defend e4 with d3. It is the calmest and most reliable way.}
(4... d6 {Black solidifies and prepares to retreat the bishop to b6. | plan: Strike in the centre now with d4.}
5. d4 {You challenge the centre while your pieces are ready.}
5... exd4 {Black takes the pawn. | plan: Recapture with the c-pawn to keep a strong pawn centre.}
6. cxd4 {Your pawn on d4 attacks the bishop on c5.}
6... Bb6 {The bishop retreats and stays active. | plan: Develop with Nc3, then castle.}
7. Nc3 {Brings a knight into play and defends e4.})
(4... Qe7 {Black defends the bishop and prepares ...Nf6. | plan: Castle first, then play d4 when your pieces are ready.}
5. O-O {Your king is safe.}
5... Nf6 {Black develops. | plan: Play d3 to keep e4 safe, then Re1 and Nbd2.}
6. d3 {Solid. It guards e4 and opens your c1 bishop.})
5. d3 {A solid move: it guards e4 and opens your c1 bishop. This setup is called the Giuoco Pianissimo, "very quiet game".}
5... d6 {Black builds a solid centre. | plan: Castle your king. Then plan Re1, Nbd2 and Bb3.}
(5... a6 {Black makes room for ...Ba7 so the bishop stays safe. | plan: Castle. Your solid centre gives you time to improve your pieces.}
6. O-O {King safety first.}
6... d6 {Black builds a solid centre. | plan: Play Bb3 to keep your bishop safe, then Re1 and Nbd2.}
7. Bb3 {The bishop keeps its diagonal.})
6. O-O {Castle early. The king gets safe and the rook joins the game.}
6... O-O {Both sides are castled. | plan: Play Re1 to protect e4 so your knights are free to move.}
7. Re1 {Guards e4 so the f3 knight can move without losing a pawn.}
7... a6 {Black makes room for the bishop. | plan: Retreat the bishop with Bb3 so it stays on the a2-g8 diagonal.}
8. Bb3 {The bishop keeps its diagonal and avoids ...Na5.}
8... Ba7 {Black keeps the bishop aimed at f2. | plan: Play h3 to stop ...Bg4, then bring a knight round with Nbd2-f1-g3.}
9. h3 {Stops ...Bg4, which would pin your knight.}
9... h6 {Black stops Bg5 in the same way. | plan: Continue with Nbd2 and Nf1-g3. Keep your pieces safe and wait for Black to slip.}
`,
  },
  {
    id: 'italian-two-knights',
    name: 'Italian Game: Two Knights Defense (4.Ng5)',
    eco: 'C55',
    side: 'white',
    category: 'e4-open',
    difficulty: 2,
    tags: ['aggressive', 'trappy'],
    summary:
      'Black answers the Italian with 3...Nf6 and hits your e4 pawn. You can reply 4.Ng5 to attack f7 a second time. It leads to sharp play where knowing a few moves wins quickly against 500-1000 opponents.',
    keyIdeas: [
      '4.Ng5 attacks f7 together with your bishop on c4.',
      'If Black plays ...d5, take on d5 and keep the initiative.',
      'If Black recaptures with the knight on d5, you get the very strong Fried Liver Attack.',
    ],
    pawnStructureNote:
      'The centre opens quickly. The e4 and d5 pawns get traded and both kings often stay in the middle for a while, so piece safety matters more than structure.',
    commonMistakes: [
      'Playing Ng5 and then retreating it with no follow-up plan.',
      'Taking on f7 when Black has enough defenders.',
      'Forgetting that ...d5 attacks your bishop on c4.',
    ],
    traps: [],
    aliases: ['Two Knights Defense', 'Two Knights', 'Italian Game'],
    line: `
1. e4 {You take the centre and open lines for your bishop and queen.}
1... e5 {Black copies you. | plan: Develop a knight and attack e5.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends e5. | plan: Develop your bishop to c4, aiming at f7.}
3. Bc4 {Aims at f7, the weakest square in Black's camp. | arrow: c4f7 red}
3... Nf6 {The Two Knights Defense. Black develops and attacks e4. | plan: Play 4.Ng5 for a sharp attack on f7.}
4. Ng5 {A second attacker on f7. If Black does nothing, Bxf7+ comes. | arrow: g5f7 red}
4... d5 {Black blocks the bishop and fights back. This is the main reply. | plan: Take the pawn with exd5.}
(4... Bc5 {Black counterattacks f2. This is the Traxler, a wild line that is risky for Black. | plan: Take f7 with the bishop: Bxf7+. You win a pawn and the king has to move.}
5. Bxf7+ {Wins a pawn and drags the king out. | arrow: c4f7 red}
5... Ke7 {The king steps up. | plan: Retreat the bishop to b3 so it stays safe. You are a pawn up.}
6. Bb3 {Keeps the extra pawn and the bishop is out of danger.})
5. exd5 {Wins a pawn and attacks the f6 knight. | arrow: e4d5 green}
5... Na5 {The best reply. Black chases your bishop instead of taking d5. | plan: Check with Bb5+. Then take back on c6 and keep the extra pawn.}
(5... Nxd5 {Black takes with the knight. This walks into the Fried Liver Attack. | plan: Play 6.Nxf7. It forks the queen and rook.}
6. Nxf7 {The knight takes f7 and forks the queen and rook. | arrow: f7d8 red}
6... Kxf7 {Black has to take. | plan: Check with Qf3+. The queen also attacks the knight on d5.}
7. Qf3+ {Check, and the queen attacks d5 as well. | arrow: f3d5 green}
7... Ke6 {The king runs into the centre. | plan: Add an attacker on d5 with Nc3. See the Fried Liver Attack lesson for the rest.}
8. Nc3 {Attacks d5 again.})
6. Bb5+ {Check, so you can take on c6 next.}
6... c6 {Black blocks the check with a pawn. | plan: Take it: dxc6. You stay a pawn up.}
7. dxc6 {You win a pawn and open lines.}
7... bxc6 {Black recaptures and gets doubled pawns. | plan: Retreat the bishop to e2. Your extra pawn is safe.}
8. Be2 {The bishop retreats and keeps all your pieces safe.}
8... h6 {Black asks the knight to move. | plan: Retreat to f3. If Black pushes ...e4, jump to e5.}
9. Nf3 {The knight returns to a good square and attacks e5.}
9... e4 {Black attacks the knight. | plan: Jump to e5, a strong square. Then castle.}
10. Ne5 {A strong outpost in the centre. | arrow: e5c6 blue}
10... Bd6 {Black attacks the knight. | plan: Support it with f4 or d4 and castle. You are a pawn up, so keep your pieces safe.}
11. f4 {Supports the knight and keeps your extra pawn.}
`,
  },
  {
    id: 'fried-liver-attack',
    name: 'Fried Liver Attack',
    eco: 'C57',
    side: 'white',
    category: 'gambit',
    difficulty: 2,
    tags: ['aggressive', 'trappy'],
    summary:
      "A sharp attack against the Two Knights Defense. After 5...Nxd5 you sacrifice a knight on f7 and chase Black's king into the open. At 500-1000 it is a real weapon, but only when Black walks into it.",
    keyIdeas: [
      "Sacrifice the knight on f7 to drag the king out of its shelter.",
      'The queen check on f3 attacks the knight on d5 and the king together.',
      "Keep developing with tempo and never let Black's king get back home.",
    ],
    pawnStructureNote:
      "The position is open and tactics matter more than pawns. Black's king is stuck on e6 or f7 and cannot castle, which is the whole point of the sacrifice.",
    commonMistakes: [
      'Playing Qe4 instead of Bb3. It lets Black get active, and the engine prefers Bb3.',
      'Attacking without developing your last pieces first.',
      'Forgetting to protect c2 after ...Nb4.',
    ],
    traps: [],
    aliases: ['Fried Liver', 'Fried Liver Attack', 'Fegatello'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight and attack e5.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends. | plan: Aim your bishop at f7.}
3. Bc4 {Aims at f7 and develops a piece. | arrow: c4f7 red}
3... Nf6 {The Two Knights Defense. | plan: Attack f7 a second time with Ng5.}
4. Ng5 {Two attackers on f7: the knight and the bishop. | arrow: g5f7 red}
4... d5 {Black blocks the bishop. | plan: Take on d5.}
5. exd5 {Wins a pawn and attacks the f6 knight.}
5... Nxd5 {Black recaptures with the knight. This is the mistake the Fried Liver punishes. | plan: Sacrifice on f7 with Nxf7. It forces the king out.}
6. Nxf7 {The knight takes f7 and forks the queen and rook. | arrow: f7d8 red}
6... Kxf7 {Black has to take or lose material. | plan: Check with Qf3+. It also attacks the knight on d5.}
7. Qf3+ {Check! The queen also attacks the knight on d5. | arrow: f3d5 green}
7... Ke6 {The best defence. The king runs into the centre. | plan: Add another attacker on d5 with Nc3.}
(7... Ke8 {The king goes home. | plan: Take the knight with Bxd5. You win a whole piece.}
8. Bxd5 {You win a piece. Black cannot take back safely because the queen on f3 hits d5.})
8. Nc3 {Brings in another attacker. If the d5 knight moves, you win more. | arrow: c3d5 green}
8... Nb4 {Black counterattacks c2. | plan: Retreat the bishop with Bb3. It keeps the pressure on d5 and covers c2.}
9. Bb3 {Keeps the attack alive and defends c2. | arrow: b3d5 green}
9... c6 {Black supports the d5 knight. | plan: Play a3 to kick the b4 knight, then d4 to open the centre.}
10. a3 {Forces the knight to decide.}
10... Na6 {The knight retreats. | plan: Open the centre with d4. Black's king is still stuck in the middle.}
11. d4 {Opens the centre while Black's king cannot hide.}
`,
  },
  {
    id: 'scotch-game',
    name: 'Scotch Game',
    eco: 'C45',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['aggressive', 'positional'],
    summary:
      'You open the centre at once with 3.d4. Your pieces become active fast and you avoid the long theory of the Ruy Lopez. A great practical choice because the main ideas are simple.',
    keyIdeas: [
      "Trade your d-pawn for Black's e-pawn to open the centre.",
      'Keep your knight on d4 as an active, central piece.',
      'Develop quickly, castle, and keep control of the centre.',
    ],
    pawnStructureNote:
      "After the pawn trade you keep a pawn on e4 against Black's d-pawn. The centre is open, so piece activity matters more than pawns.",
    commonMistakes: [
      'Bringing the queen out early where it can be attacked.',
      'Forgetting to recapture on d4 if Black takes your knight.',
      'Moving the same knight twice instead of developing the rest.',
    ],
    traps: [],
    aliases: ['Scotch Game', 'Scotch Opening'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop a knight and attack e5.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends e5. | plan: Open the centre with d4. This is the Scotch Game.}
3. d4 {You challenge Black's centre straight away. | arrow: d2d4 green}
3... exd4 {Black takes the pawn. This is by far the most common reply. | plan: Recapture with the knight. It lands on a great central square.}
4. Nxd4 {Your knight is strong on d4 and eyes the knight on c6. | arrow: d4c6 red}
4... Nf6 {Black attacks e4. | plan: Trade knights on c6, then push e5 to gain time.}
(4... Bc5 {Black attacks your knight on d4. | plan: Defend it and develop at the same time with Be3.}
5. Be3 {Defends the knight and develops.}
5... Qf6 {Black attacks the knight a second time. | plan: Defend with c3. It also prepares Bc4.}
6. c3 {Solid. Your knight is protected.}
6... Nge7 {Black develops. | plan: Play Bc4 and castle. Your position is comfortable.}
7. Bc4 {Brings your bishop to its best square.})
(4... Qh4 {Black attacks e4 with the queen. | plan: Develop and attack with Nc3. Your pieces come out with tempo.}
5. Nc3 {Defends e4 and develops.}
5... Bb4 {Black pins the knight. | plan: Take the knight on c6 first: Nxc6. It breaks up Black's pawns.}
6. Nxc6 {Black's pawn structure will be damaged.}
6... bxc6 {Black recaptures. | plan: Develop with Bd3 and castle. You are better developed.}
7. Bd3 {Brings the bishop out and protects e4.})
5. Nxc6 {You trade a knight and gain a tempo.}
5... bxc6 {Black recaptures and gets doubled pawns. | plan: Push e5, attacking the knight and gaining space.}
6. e5 {Gains space and attacks the f6 knight. | arrow: e5f6 red}
6... Qe7 {Black attacks your e5 pawn. | plan: Defend with Qe2. It also lines your queen up against Black's.}
7. Qe2 {Defends e5 and offers a queen trade. | arrow: e2e7 blue}
7... Nd5 {Black retreats and blocks the file. | plan: Play c4 to kick the knight, then develop and castle.}
8. c4 {Gains more space. The knight has to move.}
8... Ba6 {Black attacks the c4 pawn. | plan: Defend with b3 and keep your position under control.}
9. b3 {Defends c4 and keeps your queen safe.}
`,
  },
  {
    id: 'vienna-game',
    name: 'Vienna Game',
    eco: 'C26',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      'You play 2.Nc3 instead of 2.Nf3. It keeps your options open and supports a later f4. It is easy to learn and sets traps that Black players at 500-1000 often miss.',
    keyIdeas: [
      "Develop your queen's knight first and keep the f-pawn free to advance later.",
      'Aim your bishop at f7 with Bc4.',
      'If Black takes on e4 early, Qh5 creates a double attack on e4 and f7.',
    ],
    pawnStructureNote:
      'You keep a solid pawn on e4 and usually play d3 later. Black has equal central pawns, so the game becomes a fight about piece placement.',
    commonMistakes: [
      'Moving the bishop twice in the opening.',
      'Forgetting that ...Nxe4 is a real threat when your knight on c3 can be captured later.',
      'Forgetting to castle quickly.',
    ],
    traps: [],
    aliases: ['Vienna Game', 'Vienna Opening'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your queen's knight with Nc3. This is the Vienna Game.}
2. Nc3 {Develops a piece and defends e4. The f-pawn stays free to move later. | arrow: c3e4 blue}
2... Nf6 {The most common reply. Black develops and attacks e4. | plan: Develop your bishop with Bc4. If Black takes e4, you have a trick.}
(2... Nc6 {Black develops. | plan: Play Bc4 and aim at f7. Then d3 and Nf3 are solid.}
3. Bc4 {Aims at f7 and develops a piece.}
3... Nf6 {Black develops. | plan: Play d3 and Nf3, then castle.}
4. d3 {Solid and flexible.}
4... Bc5 {Black mirrors you. | plan: Develop with Nf3 and castle. You have a safe position.}
5. Nf3 {Brings your knight out.})
3. Bc4 {Aims at f7 and develops.}
3... Nxe4 {Black grabs the pawn. | plan: Play Qh5. It attacks the knight on e4 and the f7 pawn at the same time.}
4. Qh5 {A double attack on e4 and f7. | arrow: h5f7 red}
4... Nd6 {The best defence. The knight attacks your bishop. | plan: Retreat with Bb3. It keeps aiming at f7.}
5. Bb3 {The bishop stays active.}
5... Nc6 {Black defends and develops. | plan: Attack c7 with Nb5. It forces Black to defend.}
6. Nb5 {Attacks c7, where Black's king would be hurt by a knight fork. | arrow: b5c7 red}
6... g6 {Black attacks your queen. | plan: Play Qf3. It hits f7 again and eyes the c6 knight.}
7. Qf3 {The queen is safe and pressures f7.}
7... f5 {Black defends f7. | plan: Go to d5 with the queen. It attacks the rook on a8 and the pawn on c6.}
8. Qd5 {An active square: the queen attacks more than one target. | arrow: d5a8 red}
8... Qe7 {Black defends. | plan: Take on c7 with check. Nxc7+ wins a pawn and forks king and rook.}
9. Nxc7+ {A check that wins the pawn. | arrow: c7a8 red}
9... Kd8 {The king has to move. | plan: Take the rook on a8. You win material.}
10. Nxa8 {You win a rook for a knight.}
10... b6 {Black tries to trap your knight on a8. | plan: Your knight is hard to save, but you are better. Keep your pieces safe.}
`,
  },
  {
    id: 'vienna-gambit',
    name: 'Vienna Gambit',
    eco: 'C29',
    side: 'white',
    category: 'gambit',
    difficulty: 2,
    tags: ['aggressive'],
    summary:
      'After 1.e4 e5 2.Nc3 Nf6 you play 3.f4!? to fight for the centre. If Black takes on f4, you push e5 and win space. If Black plays ...d5, you get an open game with easy development.',
    keyIdeas: [
      'f4 attacks e5 and opens the f-file for your rook later.',
      'If Black takes ...exf4, push e5 to gain space and chase the knight.',
      'Develop quickly and castle before Black can attack your king.',
    ],
    pawnStructureNote:
      'You trade your f-pawn for the e-pawn. Your e- and d-pawns often become a strong centre. Your king needs care because the f-pawn has left.',
    commonMistakes: [
      'Pushing too many pawns instead of developing pieces.',
      'Forgetting to castle after the f-pawn has moved.',
      "Ignoring Black's ...Qh4+ ideas on the open e1-h4 diagonal.",
    ],
    traps: [],
    aliases: ['Vienna Gambit', 'Vienna Game'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight with Nc3.}
2. Nc3 {The Vienna. It prepares f4.}
2... Nf6 {Black develops and attacks e4. | plan: Strike with f4! This is the Vienna Gambit.}
3. f4 {Attacks e5 and fights for the centre. | arrow: f2f4 green}
3... d5 {Black counterattacks in the centre. This is the most common reply. | plan: Take on e5: fxe5.}
(3... exf4 {Black takes the pawn. | plan: Push e5! It attacks the f6 knight and gains space.}
4. e5 {Gains space and attacks the knight. | arrow: e5f6 red}
4... Qe7 {Black attacks e5. | plan: Defend with Qe2. The black knight has no good squares.}
5. Qe2 {Defends e5 and keeps the black knight with no good squares.}
5... Ng8 {The knight retreats. | plan: Develop with Nf3. You are ahead in development.}
6. Nf3 {A natural developing move.})
(3... Nc6 {Black develops. | plan: Play Nf3 and answer ...d5 with fxe5.}
4. Nf3 {Develops and prepares d4.}
4... d5 {Black strikes in the centre. | plan: Take on e5: fxe5.}
5. fxe5 {Opens the f-file.}
5... Nxe4 {Black takes e4. | plan: Develop with Bb5. It pins the knight on c6 and gets your king ready to castle.}
6. Bb5 {Pins the c6 knight.})
4. fxe5 {You win a pawn.}
4... Nxe4 {Black recaptures. | plan: Develop with Nf3.}
5. Nf3 {Develops and attacks nothing yet, but keeps you safe.}
5... Be7 {Black develops. | plan: Build the centre with d4.}
6. d4 {You take the centre.}
6... O-O {Black castles. | plan: Develop with Bd3 and castle.}
7. Bd3 {The bishop attacks the e4 knight.}
7... f5 {Black defends the knight. | plan: Take en passant with exf6. It opens lines for your pieces.}
8. exf6 {Opens the position for your pieces.}
`,
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez (Closed)',
    eco: 'C84',
    side: 'white',
    category: 'e4-open',
    difficulty: 2,
    tags: ['positional', 'solid'],
    summary:
      'The most respected e4 opening. You pin the knight on c6 with Bb5 and play for a long-term edge. At 500-1000 you will mostly meet 3...a6, and the ideas are simple: castle, support the centre and keep your bishop on the b3 diagonal.',
    keyIdeas: [
      'Bb5 puts pressure on the knight that guards e5.',
      'Castle and play Re1 and c3 to build a strong centre.',
      'Keep your bishop: after ...a6 retreat to a4 and b3.',
    ],
    pawnStructureNote:
      'The centre stays closed for a long time. You aim for d4 later. Black has a solid e5 pawn. Patience and piece placement matter more than quick tactics.',
    commonMistakes: [
      'Taking Bxc6 too early and giving up your bishop pair for nothing.',
      'Forgetting to castle.',
      'Playing d4 before your pieces are ready.',
    ],
    traps: [],
    aliases: ['Ruy Lopez', 'Spanish Game', 'Spanish Opening', 'Ruy Lopez Opening'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight to attack e5.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends e5. | plan: Pin the knight with Bb5. This is the Ruy Lopez.}
3. Bb5 {Puts pressure on the knight that defends e5. | arrow: b5c6 red}
3... a6 {The Morphy Defense: Black asks your bishop what it wants to do. This is by far the most common reply. | plan: Retreat with Ba4. You keep the pin.}
(3... Nf6 {The Berlin Defense. Black develops and attacks e4. | plan: Castle. If Black takes e4, play d4 and fight for the centre.}
4. O-O {Your king is safe.}
4... Nxe4 {Black takes the pawn. | plan: Play d4 to attack the e4 knight and open the centre.}
5. d4 {Opens the centre and attacks the e4 knight.}
5... Nd6 {The knight retreats. | plan: Take on c6 to double Black's pawns.}
6. Bxc6 {Breaks up Black's pawns.}
6... dxc6 {Black recaptures. | plan: Take on e5 to regain the pawn.}
7. dxe5 {Regains the pawn.})
(3... d6 {The Steinitz Defense. A solid choice that blocks the bishop's pressure. | plan: Take the centre with d4.}
4. d4 {Fights for the centre.}
4... Bd7 {Black unpins the knight. | plan: Develop with Nc3.}
5. Nc3 {Develops a piece.}
5... Nf6 {Black develops. | plan: Castle. Then Re1 and the centre is yours.}
6. O-O {Your king is safe.})
4. Ba4 {You keep the pin and avoid a trade.}
4... Nf6 {Black develops and attacks e4. | plan: Castle. If Black takes e4, you will take back with Re1.}
5. O-O {Castling puts your king in safety. e4 is defended tactically.}
5... Be7 {Black develops. | plan: Defend e4 with Re1.}
6. Re1 {Guards e4 so your knight is free to move.}
6... b5 {Black attacks your bishop. | plan: Retreat to b3.}
7. Bb3 {The bishop stays on the a2-g8 diagonal.}
7... d6 {Black supports the e5 pawn. | plan: Play c3, which prepares d4.}
8. c3 {Prepares d4 and gives the bishop a retreat on c2.}
8... O-O {Black castles. | plan: Play h3 to stop ...Bg4, then prepare d4.}
9. h3 {Stops ...Bg4 and gives your king room.}
9... Na5 {Black attacks your bishop. | plan: Retreat with Bc2. Then play d4 when ready.}
10. Bc2 {The bishop retreats and supports the e4 pawn.}
10... c5 {Black stakes his claim in the centre. | plan: Play d4 now. This is the main idea of the opening.}
11. d4 {Fights for the centre.}
`,
  },
  {
    id: 'danish-gambit',
    name: 'Danish Gambit',
    eco: 'C21',
    side: 'white',
    category: 'gambit',
    difficulty: 2,
    tags: ['aggressive', 'trappy'],
    summary:
      'You sacrifice one or two pawns for rapid development and open diagonals towards Black\'s king. It is not sound against perfect defence, but at 500-1000 it wins a lot of games because Black often takes the pawns and then does not know how to defend.',
    keyIdeas: [
      'Give up pawns to bring out all your pieces quickly.',
      'Your two bishops aim at Black\'s king side and at f7.',
      "Don't spend time getting the pawns back: keep attacking.",
    ],
    pawnStructureNote:
      'You are behind in pawns but ahead in development. The open centre helps your bishops. If Black plays accurately you may have to trade queens and play for a small edge.',
    commonMistakes: [
      'Forgetting to recapture on b2 with the bishop.',
      'Spending a move on pawn-grabbing instead of developing.',
      "Playing Qxd8 when it just trades off your attack.",
    ],
    traps: [],
    aliases: ['Danish Gambit', 'Danish Opening'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Open the centre with d4.}
2. d4 {You attack the e5 pawn and offer a trade.}
2... exd4 {Black takes. | plan: Play c3! You offer a pawn for fast development.}
3. c3 {The Danish Gambit. You offer a second pawn. | arrow: c2c3 green}
3... dxc3 {Black takes the second pawn. | plan: Develop your bishop to c4, aiming at f7.}
(3... d5 {Black declines and strikes back in the centre. | plan: Take on d5 and get your pawn back.}
4. exd5 {You win the pawn back.}
4... Qxd5 {Black recaptures. | plan: Take back on d4 with the c-pawn.}
5. cxd4 {Your centre is strong and the position is equal.}
5... Nc6 {Black develops. | plan: Develop with Nf3 and castle.}
6. Nf3 {A natural developing move.})
4. Bc4 {Your bishop aims at f7. You offer a third pawn. | arrow: c4f7 red}
4... cxb2 {Black takes again. | plan: Recapture on b2 with the bishop. Your bishop hits g7.}
5. Bxb2 {Both your bishops aim at Black's king side. | arrow: b2g7 green}
5... d5 {Black fights back and blocks the c4 bishop. | plan: Take the pawn with Bxd5.}
6. Bxd5 {You take the d5 pawn.}
6... Nf6 {Black attacks the bishop. | plan: Take on f7 with check.}
7. Bxf7+ {Check! The bishop takes a pawn and drags the king out.}
7... Kxf7 {Black takes the bishop. | plan: Take Black's queen with Qxd8. Black will check and take yours next.}
8. Qxd8 {You take Black's queen. Black checks first and takes yours next.}
8... Bb4+ {Black checks and attacks the queen. | plan: Block with Qd2.}
9. Qd2 {Blocks the check and trades queens.}
9... Bxd2+ {Black takes. | plan: Take back with the knight. You have the bishop pair and a lead in development.}
10. Nxd2 {You have the bishop pair and a development lead.}
`,
  },
  {
    id: 'evans-gambit',
    name: 'Evans Gambit',
    eco: 'C51',
    side: 'white',
    category: 'gambit',
    difficulty: 2,
    tags: ['aggressive', 'positional'],
    summary:
      'After 1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 you play 4.b4!? to gain time and a big centre with c3 and d4. If Black takes the pawn, you get an open, active position that beginners love.',
    keyIdeas: [
      'Sacrifice the b-pawn to gain time for c3 and d4.',
      'Build a strong centre with pawns on e4 and d4.',
      'Castle early and open the centre before Black can untangle.',
    ],
    pawnStructureNote:
      'You are a pawn down but have a big centre. Black\'s extra pawn is the b-pawn, which is on the edge and not very valuable.',
    commonMistakes: [
      'Forgetting c3 after Black takes on b4.',
      'Moving the queen out too early.',
      'Playing d4 before castling when the position is open.',
    ],
    traps: [],
    aliases: ['Evans Gambit'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends. | plan: Aim your bishop at f7.}
3. Bc4 {Aims at f7 and develops a piece.}
3... Bc5 {Black mirrors you. | plan: Play 4.b4! It is the Evans Gambit.}
4. b4 {A pawn offer to gain time. If the bishop takes, c3 and d4 will follow. | arrow: b2b4 green}
4... Bxb4 {Black takes the pawn. This is the most common reply. | plan: Play c3. It attacks the bishop and prepares d4.}
(4... Bb6 {Black declines by retreating. | plan: Play a4 or b5 to gain space. The a4 idea threatens to trap the bishop.}
5. a4 {Threatens a5 to trap the bishop.}
5... a6 {Black prepares to answer a5. | plan: Play b5 to attack the c6 knight.}
6. b5 {Attacks the knight on c6.})
5. c3 {Attacks the bishop and prepares d4. | arrow: c3b4 red}
5... Ba5 {The bishop retreats and keeps an eye on e1. | plan: Play d4 right away. You take the centre and open lines.}
(5... Be7 {The bishop retreats to a safer square. | plan: Play d4 and fight for the centre.}
6. d4 {You take the centre.}
6... Na5 {Black attacks your bishop. | plan: Take on e5. Your knight takes a pawn and the bishop is safe.}
7. Nxe5 {Takes a pawn and keeps the bishop safe.})
6. d4 {You take the centre. If Black takes on d4 you castle.}
6... exd4 {Black takes the pawn. | plan: Castle. You are two pawns down for now but ahead in development.}
7. O-O {Castling. The king is safe and the rook is ready.}
7... d6 {Black blocks the diagonal. | plan: Take back on d4 with the pawn. Your centre is strong.}
8. cxd4 {Your pawn centre is big again.}
8... Bb6 {The bishop retreats. | plan: Develop with Nc3 and then push the e-pawn when you can.}
9. Nc3 {Develops a piece and defends e4.}
`,
  },
  {
    id: 'bishops-opening',
    name: "Bishop's Opening",
    eco: 'C23',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      'You play 2.Bc4 immediately. It develops a piece, eyes f7 and keeps your options open: you can play Nf3, d3 or the Vienna-style Nc3 later. A flexible and easy opening for beginners.',
    keyIdeas: [
      'The bishop on c4 attacks f7 from move 2.',
      'Choose between a calm d3 setup or a sharper d4.',
      "Don't let Black take e4 for free.",
    ],
    pawnStructureNote:
      'Your e4 pawn is the base. After d3 and c3 you get a solid centre like the Giuoco Piano. If you play d4, the centre opens.',
    commonMistakes: [
      'Letting Black take on e4 with ...Nxe4 when it is not defended.',
      'Bringing the queen out too early.',
      'Forgetting to castle.',
    ],
    traps: [],
    aliases: ["Bishop's Opening", 'Bishops Opening'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your bishop to c4 right away.}
2. Bc4 {Develops and eyes f7. This is the Bishop's Opening. | arrow: c4f7 red}
2... Nf6 {Black develops and attacks e4. | plan: Defend e4 with d3. It keeps your position solid.}
(2... Bc5 {Black mirrors you. | plan: Develop with Nf3. You attack e5 and can transpose to the Italian.}
3. Nf3 {Develops and attacks e5.}
3... d6 {Black defends. | plan: Play c3 and d4 to build a strong centre.}
4. c3 {Prepares d4.}
4... Nf6 {Black develops. | plan: Strike with d4 now.}
5. d4 {Challenges the centre.}
5... exd4 {Black takes. | plan: Take back with the c-pawn.}
6. cxd4 {Attacks the bishop.}
6... Bb6 {The bishop retreats. | plan: Develop with Nc3 and castle.}
7. Nc3 {Develops and defends e4.})
3. d3 {Defends e4 and opens the c1 bishop.}
3... c6 {Black prepares ...d5. | plan: Develop with Nf3.}
4. Nf3 {Develops and keeps e5 under attack.}
4... d5 {Black strikes in the centre. | plan: Retreat your bishop with Bb3. It stays on the diagonal.}
5. Bb3 {The bishop stays active.}
5... Bd6 {Black develops. | plan: Develop with Nc3 and castle.}
6. Nc3 {Develops a piece.}
6... O-O {Black castles. | plan: Castle too. Your king is safe and the position is balanced.}
7. O-O {Both kings are safe.}
`,
  },
  {
    id: 'ponziani',
    name: 'Ponziani Opening',
    eco: 'C44',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      'After 1.e4 e5 2.Nf3 Nc6 you play 3.c3 to prepare d4. It is easy to learn, avoids heavy theory and sets a few small traps. Many Black players at 500-1000 do not know how to answer it.',
    keyIdeas: [
      'c3 prepares d4 and gives you a big pawn centre.',
      'After ...d5, play Qa4 to pin the c6 knight and attack e5.',
      'If Black attacks e4, support with d4 and use the space.',
    ],
    pawnStructureNote:
      'Your pawns on c3 and d4 form a strong centre. If Black blocks with ...d5, you can trade and keep a healthy structure.',
    commonMistakes: [
      'Not playing d4 after c3.',
      'Moving the queen to a4 and forgetting ...Nd4 tactics.',
      'Falling asleep after the opening: keep developing.',
    ],
    traps: [],
    aliases: ['Ponziani Opening', 'Ponziani'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends e5. | plan: Play c3. It prepares d4. This is the Ponziani.}
3. c3 {Prepares d4. Black must react now. | arrow: d2d4 green}
3... d5 {Black strikes in the centre. This is the most common reply. | plan: Play Qa4. It pins the c6 knight and attacks e5.}
(3... Nf6 {Black attacks e4. | plan: Play d4. If Black takes e4, push d5 to gain space.}
4. d4 {Fights for the centre.}
4... Nxe4 {Black takes the pawn. | plan: Push d5. It attacks the c6 knight and forces it to move.}
5. d5 {Attacks the knight on c6.}
5... Ne7 {The knight retreats. | plan: Take on e5. You regain the pawn.}
6. Nxe5 {Regains the pawn.}
6... Ng6 {Black develops. | plan: Develop your queen to d4 where it is strong and active.}
7. Qd4 {A strong, active square.})
4. Qa4 {Pins the knight on c6 and attacks e5. | arrow: a4c6 red}
4... Nf6 {Black attacks e4. | plan: Take on e5. It wins a pawn and attacks the c6 knight.}
5. Nxe5 {You win a pawn and threaten the knight on c6.}
5... Bd6 {Black attacks your knight. | plan: Take on c6 first and then support the centre with d3.}
6. Nxc6 {Trades and breaks up Black's pawns.}
6... bxc6 {Black recaptures. | plan: Play d3 to defend e4 and keep your pawn.}
7. d3 {Defends e4. You are solid and a pawn ahead.}
`,
  },
  {
    id: 'kings-gambit',
    name: "King's Gambit",
    eco: 'C33',
    side: 'white',
    category: 'gambit',
    difficulty: 3,
    tags: ['aggressive', 'trappy'],
    summary:
      'The romantic opening: 2.f4 offers a pawn to open the f-file and attack Black\'s king. It is risky and not objectively best, but at 500-1000 attacking chances usually matter more than a pawn.',
    keyIdeas: [
      'Offer the f-pawn to take control of the centre and open the f-file.',
      'Develop quickly and castle to use the open f-file.',
      "If Black declines, play Nf3 and d4 and you have a big centre.",
    ],
    pawnStructureNote:
      'After ...exf4 your king side is open, so your king is a bit exposed. You get the centre and fast development in return.',
    commonMistakes: [
      'Playing h4 and g4 ideas too early without developing.',
      'Forgetting about the ...Qh4+ check on the open diagonal.',
      "Falling for the 'greedy' ...g5 push without knowing what to do next.",
    ],
    traps: [],
    aliases: ["King's Gambit", 'Kings Gambit'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Offer the f-pawn with f4. This is the King's Gambit.}
2. f4 {You offer a pawn to open the f-file and take the centre. | arrow: f2f4 green}
2... exf4 {Black accepts the gambit. This is the most common reply. | plan: Develop with Nf3. It stops ...Qh4+ and attacks e5 later.}
(2... Bc5 {Black declines and attacks f2. | plan: Develop with Nf3 and play c3 followed by d4 for a big centre.}
3. Nf3 {Stops ...Qh4+ and develops.}
3... d6 {Black solidifies. | plan: Play c3 and d4 to build your centre.}
4. c3 {Prepares d4.}
4... Nf6 {Black develops. | plan: Strike in the centre with d4.}
5. d4 {You take the centre.}
5... exd4 {Black takes. | plan: Recapture with the c-pawn.}
6. cxd4 {Attacks the bishop on c5.}
6... Bb4+ {Black checks. | plan: Block with Bd2. It also develops your bishop.}
7. Bd2 {Blocks and develops.})
(2... d5 {The Falkbeer Counter-Gambit. Black strikes back in the centre. | plan: Take on d5. Stay calm and be ready for ...e4.}
3. exd5 {You take the pawn.}
3... e4 {Black gains space and attacks. | plan: Play d3 to challenge the e4 pawn and develop quickly.}
4. d3 {Challenges the pawn.}
4... Nf6 {Black develops. | plan: Take on e4 and develop. You are fine.}
5. dxe4 {Wins the pawn.}
5... Nxe4 {Black recaptures. | plan: Develop with Nf3. Your position is solid.}
6. Nf3 {Develops a piece.})
3. Nf3 {Develops and stops ...Qh4+. | arrow: g1f3 green}
3... g5 {Black defends the extra pawn with ...g5. | plan: Play h4 to attack the g5 pawn and open the h-file.}
(3... d6 {A solid reply. | plan: Play d4, take the centre.}
4. d4 {You take the centre.}
4... g5 {Black defends f4. | plan: Play h4 to attack the g5 pawn.}
5. h4 {Challenges the advanced pawn.})
4. h4 {Attacks the g5 pawn.}
4... g4 {Black pushes. | plan: Jump into e5 with the knight. This is the Kieseritzky Gambit.}
5. Ne5 {Your knight lands on a strong square, attacking g4 and f7. | arrow: e5g4 red}
5... Nf6 {Black develops and attacks g4 again. | plan: Develop with Bc4 and prepare d4.}
6. Bc4 {Aims at f7 and prepares to castle.}
`,
  },
  {
    id: 'four-knights-game',
    name: 'Four Knights Game (Spanish)',
    eco: 'C48',
    side: 'white',
    category: 'e4-open',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'A calm, classical way to play: develop both knights, pin the c6 knight and castle. There is little theory and no big risk. Good for learning how to develop and how to build a plan.',
    keyIdeas: [
      'Develop both knights, then the bishop, then castle.',
      'The pin on the c6 knight keeps Black tied up.',
      'Trade your knight on c3 for the bishop only when it helps.',
    ],
    pawnStructureNote:
      'After the trades, Black\'s pawn structure is a bit more damaged on the queen side. You keep a solid centre with e4 and d3.',
    commonMistakes: [
      'Ignoring the ...Bxc3 and ...Nxe4 ideas.',
      'Forgetting to castle before attacking.',
      'Trading everything off and playing for a draw by accident.',
    ],
    traps: [],
    aliases: ['Four Knights Game', 'Four Knights'],
    line: `
1. e4 {You take the centre.}
1... e5 {Black copies you. | plan: Develop your knight.}
2. Nf3 {Develops and attacks e5.}
2... Nc6 {Black defends e5. | plan: Develop your other knight with Nc3.}
3. Nc3 {Develops the second knight and protects e4.}
3... Nf6 {Black develops symmetrically. | plan: Pin the c6 knight with Bb5.}
4. Bb5 {Pins the knight on c6 and prepares to castle. | arrow: b5c6 red}
4... Bb4 {Black copies the pin. | plan: Castle. Your king is safe and your rook is ready.}
(4... Nd4 {Black attacks your bishop with the knight. | plan: Take the knight with Nxd4. Then push e5 to gain time.}
5. Nxd4 {You trade a pair of knights.}
5... exd4 {Black recaptures and attacks your c3 knight. | plan: Push e5. It attacks the f6 knight and gains time.}
6. e5 {Attacks the knight on f6 and gains space.}
6... dxc3 {Black takes your knight. | plan: Take the knight on f6, then recapture on c3. The game is equal.}
7. exf6 {Takes the knight.}
7... Qxf6 {Black recaptures. | plan: Take back on c3 with the d-pawn.}
8. dxc3 {The position is equal and simple to play.})
5. O-O {Castling is the natural move.}
5... O-O {Black castles too. | plan: Play d3. It defends e4 and prepares Bg5.}
6. d3 {A solid move: it defends e4 and opens the c1 bishop.}
6... Bxc3 {Black trades. | plan: Take back with the b-pawn. Your bishop pair is intact.}
7. bxc3 {Opens the b-file and keeps your structure healthy.}
7... d6 {Black solidifies. | plan: Develop your bishop with Bg5. It pins the f6 knight.}
8. Bg5 {Pins the f6 knight.}
8... Ne7 {Black unpins by moving the other knight. | plan: Regroup with Ne1. Then f4 if you want to attack.}
9. Ne1 {The knight heads for d3 or f3. A solid plan.}
`,
  },
]
