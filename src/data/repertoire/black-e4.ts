import type { OpeningSource } from '../types';

// Black repertoire against 1.e4. You play Black, so every White move needs a "plan:".
// Annotation syntax: see white-e4.ts.

export const blackE4: OpeningSource[] = [
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defense',
    eco: 'B12',
    side: 'black',
    category: 'vs-e4',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'A very solid defence to 1.e4. You support ...d5 with a pawn on c6 and your light-squared bishop gets out before you close the pawn chain. There are few traps and the plans are clear, ideal for 500-1000 players.',
    keyIdeas: [
      'Play ...c6 and ...d5 to challenge the centre safely.',
      'Develop your light-squared bishop (...Bf5) before playing ...e6.',
      'Your pawn structure is healthy, so you can play patiently and wait for mistakes.',
    ],
    pawnStructureNote:
      'You have pawns on c6, d5 and e6, a solid chain. After trades you often get a healthy structure with no weak pawns, while White has to prove an advantage.',
    commonMistakes: [
      'Playing ...e6 before ...Bf5, which locks in your bishop.',
      'Taking too many pawns early and falling behind in development.',
      'Missing that White can attack the bishop with h4-h5 or Ng5.',
    ],
    traps: [],
    aliases: ['Caro-Kann', 'Caro Kann', 'Caro-Kann Defense'],
    line: `
1. e4 {White takes the centre. | plan: Reply with ...c6. It prepares ...d5 with a solid pawn chain.}
1... c6 {The Caro-Kann. You prepare ...d5 and keep your pieces safe.}
2. d4 {White takes more space. | plan: Strike back at once with ...d5.}
2... d5 {You challenge the centre. Your pawn is protected by the c6 pawn.}
3. Nc3 {White defends e4. | plan: Take the pawn with ...dxe4. Your light bishop will have a good square.}
(3. e5 {The Advance Variation. White gains space. | plan: Bring your bishop out with ...Bf5 before you play ...e6.}
3... Bf5 {Your bishop gets outside the pawn chain.}
4. Nf3 {White develops. | plan: Play ...e6. It supports d5 and prepares ...c5.}
4... e6 {Solid. The bishop is already outside the chain.}
5. Be2 {White develops. | plan: Attack the centre with ...c5.}
5... c5 {You hit d4, the base of White's pawn chain.}
6. Be3 {White protects d4. | plan: Develop with ...Nc6 to add more pressure on d4.}
6... Nc6 {Another attacker on d4.})
(3. exd5 {The Exchange Variation. | plan: Recapture with the pawn: ...cxd5. The structure is symmetrical and easy to play.}
3... cxd5 {You get a symmetrical structure.}
4. Bd3 {White develops. | plan: Develop with ...Nc6.}
4... Nc6 {Develops and pressures d4.}
5. c3 {White solidifies. | plan: Develop with ...Nf6.}
5... Nf6 {Develops and attacks nothing yet.}
6. Bf4 {White develops. | plan: Pin the knight with ...Bg4. It also pressures d4.}
6... Bg4 {Develops with a pin.})
3... dxe4 {You take the pawn. White will take it back.}
4. Nxe4 {White recaptures. | plan: Develop the bishop with ...Bf5 now. It is the main point of the Caro-Kann.}
4... Bf5 {The bishop gets out before you play ...e6 and attacks the knight.}
5. Ng3 {The knight attacks your bishop. | plan: Retreat to g6. It is safe there and still eyes the b1-h7 diagonal.}
5... Bg6 {The bishop is safe on g6.}
6. h4 {White threatens h5 to trap the bishop. | plan: Play ...h6 so the bishop can go to h7.}
6... h6 {Prepares ...Bh7 and stops Ng5 ideas.}
7. Nf3 {White develops. | plan: Develop with ...Nd7. It guards f6 and keeps your options open.}
7... Nd7 {A flexible developing move.}
8. h5 {White attacks the bishop. | plan: Retreat with ...Bh7. The bishop is safe.}
8... Bh7 {The bishop stays alive and eyes d3.}
9. Bd3 {White offers a trade. | plan: Take it with ...Bxd3. Trading White's good bishop helps you.}
9... Bxd3 {You trade bishops.}
10. Qxd3 {White recaptures. | plan: Play ...e6 and develop with ...Ngf6. Your position is solid.}
10... e6 {Solid and flexible. You are comfortable.}
`,
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian Defense',
    eco: 'B01',
    side: 'black',
    category: 'vs-e4',
    difficulty: 1,
    tags: ['solid', 'aggressive'],
    summary:
      'You take the centre pawn at once with 1...d5. After 2.exd5 Qxd5 your queen comes out early, which is unusual, but you develop quickly and have an easy position. A simple opening with few moves to learn.',
    keyIdeas: [
      'Hit e4 straight away with ...d5, and take back with the queen.',
      'After Nc3 move the queen to a5 and keep developing.',
      'Play ...c6 and ...Bf5 to get a solid, comfortable position.',
    ],
    pawnStructureNote:
      'White has a pawn on d4 and you have ...c6 and ...e6. You are solid and have no weaknesses. White usually has slightly more space.',
    commonMistakes: [
      'Moving the queen more than you need to.',
      'Taking free pawns and ignoring development.',
      'Forgetting that White gains time when you move the queen.',
    ],
    traps: [],
    aliases: ['Scandinavian Defense', 'Scandinavian', 'Center Counter Defense', 'Centre Counter'],
    line: `
1. e4 {White takes the centre. | plan: Hit the e4 pawn with ...d5. This is the Scandinavian.}
1... d5 {You challenge the centre immediately.}
2. exd5 {White takes the pawn. | plan: Take it back with the queen, ...Qxd5, or with ...Nf6.}
2... Qxd5 {The most common recapture. Your queen is active.}
(2... Nf6 {The Modern Scandinavian. You develop first and take back later. | plan: After d4 take the pawn back with ...Nxd5.}
3. d4 {White takes the centre. | plan: Take back with ...Nxd5.}
3... Nxd5 {You win the pawn back.}
4. Nf3 {White develops. | plan: Develop with ...Bg4 or ...g6. Stay solid.}
4... Bg4 {Pins the knight and develops.}
5. Be2 {White develops. | plan: Play ...e6 and then ...Nc6.}
5... e6 {A solid setup.}
6. O-O {White castles. | plan: Develop with ...Nc6.}
6... Nc6 {Develops and pressures d4.})
3. Nc3 {White attacks your queen and develops. | plan: Move the queen to a5. It is safe there and pins the knight.}
(3. Nf3 {White develops first and delays Nc3. | plan: Pin the knight with ...Bg4. It develops with tempo.}
3... Bg4 {Develops with a pin.}
4. Be2 {White unpins and develops. | plan: Develop with ...Nc6.}
4... Nc6 {Develops and eyes d4.})
3... Qa5 {The queen is safe and eyes the c3 knight.}
4. d4 {White takes the centre. | plan: Develop with ...Nf6.}
4... Nf6 {Develops and attacks e4.}
5. Nf3 {White develops. | plan: Play ...c6. It gives the queen a retreat to c7.}
5... c6 {Solid. It guards d5 and gives the queen the c7 square.}
6. Bc4 {White develops. | plan: Develop your bishop with ...Bf5, before ...e6.}
6... Bf5 {The bishop gets out before you play ...e6.}
7. Bd2 {White develops and unpins. | plan: Play ...e6 and develop with ...Bb4.}
7... e6 {Solid. You are ready to develop.}
8. Qe2 {White develops. | plan: Pin the knight with ...Bb4.}
8... Bb4 {Pins the knight. You are well developed.}
`,
  },
  {
    id: 'french-defense',
    name: 'French Defense',
    eco: 'C11',
    side: 'black',
    category: 'vs-e4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      'You answer 1.e4 with ...e6 and then ...d5. It gives you a solid pawn chain and a clear plan: attack White\'s centre with ...c5. Your light bishop can be a bit passive, so learn how to free it.',
    keyIdeas: [
      'Play ...e6 and ...d5, then attack d4 with ...c5.',
      'Your pawn chain points at the queen side: that is where you play.',
      'Trade off or free your light-squared bishop so it does not stay locked in.',
    ],
    pawnStructureNote:
      'Your pawns on e6 and d5 form a solid chain. White often has a pawn on e5 which cramps you, but it can become a target for ...c5 and ...f6.',
    commonMistakes: [
      'Forgetting to attack the centre with ...c5.',
      'Leaving your light bishop on c8 and never freeing it.',
      'Ignoring the danger on your king side when White plays Bd3 and Qg4.',
    ],
    traps: [],
    aliases: ['French Defense', 'French Defence', 'French'],
    line: `
1. e4 {White takes the centre. | plan: Play ...e6. This is the French Defense.}
1... e6 {You prepare ...d5 with a solid pawn chain.}
2. d4 {White takes the centre. | plan: Strike with ...d5.}
2... d5 {You challenge e4.}
3. Nc3 {White defends e4. | plan: Develop with ...Nf6 and attack e4 again.}
(3. Nd2 {The Tarrasch. White keeps the c1 bishop free. | plan: Play ...c5 at once. It attacks d4.}
3... c5 {You hit d4 at once.}
4. exd5 {White takes. | plan: Recapture with the pawn: ...exd5. The position is symmetrical and easy.}
4... exd5 {Solid. You have an isolated-pawn structure but good piece play.}
5. Ngf3 {White develops. | plan: Develop with ...Nc6.}
5... Nc6 {Develops and adds pressure to d4.}
6. Bb5 {White pins the knight. | plan: Play ...Bd6 and castle.}
6... Bd6 {Develops and eyes the king side.}
7. dxc5 {White takes a pawn. | plan: Take back with ...Bxc5. The bishop is active.}
7... Bxc5 {Recaptures with development.}
8. O-O {White castles. | plan: Develop with ...Nge7 and castle.}
8... Ne7 {Develops a piece.})
(3. e5 {The Advance Variation. White gains space. | plan: Attack the base of White's chain with ...c5.}
3... c5 {You attack the d4 pawn.}
4. c3 {White protects d4. | plan: Develop with ...Nc6 to add more pressure.}
4... Nc6 {Another attacker on d4.}
5. Nf3 {White develops. | plan: Play ...Qb6. It attacks d4 and b2.}
5... Qb6 {Doubles the pressure on d4 and eyes b2.}
6. a3 {White prepares b4. | plan: Play ...c4 to stop b4 and cramp White's queen side.}
6... c4 {Stops b4 and gains space.})
(3. exd5 {The Exchange Variation. | plan: Recapture with ...exd5. The position is symmetrical and simple.}
3... exd5 {Symmetrical.}
4. Nf3 {White develops. | plan: Develop with ...Nf6.}
4... Nf6 {Develops and prepares to castle.}
5. Bd3 {White develops. | plan: Play ...Bd6 and castle.}
5... Bd6 {Solid development.})
3... Nf6 {You develop and attack e4.}
4. Bg5 {White pins your knight. | plan: Unpin with ...Be7. Your position is solid.}
4... Be7 {Breaks the pin.}
5. e5 {White attacks the knight. | plan: Move it to d7. It is safe there and also guards e5.}
5... Nfd7 {The knight retreats to a good square.}
6. Bxe7 {White trades bishops. | plan: Take back with the queen: ...Qxe7.}
6... Qxe7 {You recapture.}
7. f4 {White builds a big centre. | plan: Castle to get your king safe.}
7... O-O {Your king is safe.}
8. Nf3 {White develops. | plan: Strike at the centre with ...c5.}
8... c5 {You attack d4. This is the main idea of the French.}
9. Qd2 {White protects. | plan: Develop with ...Nc6 and keep the pressure on d4.}
9... Nc6 {More pressure on d4.}
10. O-O-O {White castles queen side. | plan: Take on d4 with ...cxd4 to open the c-file for your rook.}
`,
  },
  {
    id: 'sicilian-kan',
    name: 'Sicilian Defense: Kan Variation',
    eco: 'B41',
    side: 'black',
    category: 'vs-e4',
    difficulty: 2,
    tags: ['positional', 'solid'],
    summary:
      'A beginner-friendly Sicilian. You play ...c5, ...e6 and ...a6, then bring pieces out to flexible squares. You avoid the heavy theory of the Najdorf, and White gets no easy attack.',
    keyIdeas: [
      'Play ...c5 to fight the centre from the side and create an imbalance.',
      'Use ...e6 and ...a6 for a flexible setup and extra queen side space.',
      'Develop with ...Nf6, ...Qc7 and ...d6, castle and wait to counterattack.',
    ],
    pawnStructureNote:
      'You trade your c-pawn for White\'s d-pawn. You have a healthy pawn majority on the queen side while White has a central pawn majority. Both sides have plans.',
    commonMistakes: [
      'Playing too passively and letting White attack on the king side.',
      'Leaving the king in the middle for too long.',
      'Playing ...d5 too early without being ready.',
    ],
    traps: [],
    aliases: ['Sicilian Defense', 'Sicilian Kan', 'Kan Variation', 'Sicilian'],
    line: `
1. e4 {White takes the centre. | plan: Play ...c5. This is the Sicilian Defense.}
1... c5 {You fight the centre from the side. The game becomes unbalanced.}
2. Nf3 {White develops. | plan: Play ...e6 to prepare ...d5 or ...a6.}
(2. c3 {The Alapin. White prepares d4. | plan: Meet it with ...d5. Take the centre.}
2... d5 {You fight the centre immediately.}
3. exd5 {White takes. | plan: Take back with the queen: ...Qxd5.}
3... Qxd5 {Your queen is active.}
4. d4 {White takes the centre. | plan: Develop with ...Nf6.}
4... Nf6 {Develops and attacks nothing yet.}
5. Nf3 {White develops. | plan: Pin the knight with ...Bg4.}
5... Bg4 {Develops with a pin.})
(2. Nc3 {The Closed Sicilian. White avoids d4. | plan: Develop with ...Nc6 and set up a fianchetto with ...g6.}
2... Nc6 {Develops and eyes d4.}
3. g3 {White fianchettoes. | plan: Do the same with ...g6.}
3... g6 {You copy the setup.}
4. Bg2 {White develops. | plan: Develop your bishop with ...Bg7.}
4... Bg7 {The bishop gets the long diagonal.})
2... e6 {Solid. You prepare ...a6 and ...d5 in some lines.}
3. d4 {White opens the centre. | plan: Take with ...cxd4. You trade your side pawn for White's centre pawn.}
3... cxd4 {You trade a wing pawn for a centre pawn.}
4. Nxd4 {White recaptures. | plan: Play ...a6. It stops Nb5 and Bb5 ideas and prepares ...b5.}
4... a6 {The Kan move. It keeps your options open.}
5. Bd3 {White develops. | plan: Develop with ...Nf6. It attacks e4.}
5... Nf6 {Develops and attacks e4.}
6. O-O {White castles. | plan: Play ...Qc7. It develops the queen and prepares ...Nc6.}
6... Qc7 {Develops the queen. It protects e5 and eyes the c-file.}
7. Qe2 {White develops. | plan: Play ...d6 to solidify the centre.}
7... d6 {Solid. It gives the bishop on c8 room.}
8. c4 {White takes space. | plan: Develop with ...Nbd7. You are ready to castle.}
8... Nbd7 {Develops the last minor piece to a good square.}
9. Nc3 {White develops. | plan: Play ...Be7 and castle. Your position is solid and has counterplay.}
`,
  },
  {
    id: 'petrov-defense',
    name: 'Petrov Defense',
    eco: 'C42',
    side: 'black',
    category: 'vs-e4',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      'You copy White\'s knight move with 2...Nf6. It is solid and symmetrical, but you have to know one rule: do not take on e4 before you kick the e5 knight away with ...d6. Many 500-1000 players walk into this trap.',
    keyIdeas: [
      'After Nxe5, play ...d6 first. Do not take on e4 yet!',
      'Only after kicking the knight away do you take e4 with ...Nxe4.',
      'You get an equal, solid position with easy development.',
    ],
    pawnStructureNote:
      'The centre is open after the early trades. Pawns are symmetrical, so piece activity decides the game. Black has to be careful about the e4 pawn tricks.',
    commonMistakes: [
      'Taking on e4 too early: 3...Nxe4? 4.Qe2! and Black has to find only moves.',
      'Playing ...Nxe4 when your king is exposed to an e-file pin.',
      'Not developing and falling behind after the trades.',
    ],
    traps: ['petrov-trap'],
    aliases: ['Petrov Defense', 'Petroff Defense', 'Russian Game', "Petrov's Defense", 'Petroff'],
    line: `
1. e4 {White takes the centre. | plan: Play ...e5 to take the centre too.}
1... e5 {You fight for the centre.}
2. Nf3 {White attacks e5. | plan: Counterattack with ...Nf6. This is the Petrov.}
2... Nf6 {You attack e4 instead of defending e5.}
3. Nxe5 {White takes your pawn. | plan: Do NOT take e4 yet. Kick the knight away with ...d6 first. | trap: petrov-trap}
(3. d4 {White takes the centre. | plan: Take on e4 with ...Nxe4. It is fine here.}
3... Nxe4 {Takes a pawn.}
4. Bd3 {White develops. | plan: Support the knight with ...d5.}
4... d5 {Supports the knight and holds the centre.}
5. Nxe5 {White takes e5. | plan: Develop with ...Nd7. You are trading pieces to relieve the pressure.}
5... Nd7 {Offers a knight trade.}
6. Nxd7 {White trades. | plan: Take back with the bishop: ...Bxd7.}
6... Bxd7 {Develops the bishop.}
7. O-O {White castles. | plan: Develop with ...Bd6 and castle.}
7... Bd6 {Develops and eyes the king side.})
3... d6 {Attacks the knight. It is the key move of the Petrov.}
4. Nf3 {The knight retreats. | plan: Now take on e4 with ...Nxe4. It is safe.}
4... Nxe4 {Takes the pawn. Everything is protected.}
5. d4 {White takes the centre. | plan: Support the knight with ...d5.}
5... d5 {Supports the e4 knight and fights for the centre.}
6. Bd3 {White develops. | plan: Develop with ...Nc6 and attack d4.}
6... Nc6 {Develops and attacks d4.}
7. O-O {White castles. | plan: Develop with ...Be7 and castle.}
7... Be7 {Develops. You are ready to castle.}
8. c4 {White attacks d5. | plan: Hit the bishop with ...Nb4. It threatens the bishop and eyes c2.}
8... Nb4 {Attacks the bishop on d3.}
9. Be2 {The bishop retreats. | plan: Castle. Your king is safe.}
9... O-O {Your king is safe.}
10. Nc3 {White develops. | plan: Develop your bishop with ...Bf5 and play ...c6 if needed.}
10... Bf5 {Develops your last minor piece.}
`,
  },
  {
    id: 'two-knights-defense-black',
    name: 'Two Knights Defense (vs the Italian)',
    eco: 'C55',
    side: 'black',
    category: 'vs-e4',
    difficulty: 1,
    tags: ['solid', 'aggressive'],
    summary:
      'When White plays the Italian with 3.Bc4, you answer 3...Nf6 and attack e4. It is a very active reply. If White tries the 4.Ng5 attack, the key move is 4...d5 and then 5...Na5, not 5...Nxd5, which runs into the Fried Liver.',
    keyIdeas: [
      'Develop with ...Nf6 and attack e4 right away.',
      'Against Ng5, strike back with ...d5 and play ...Na5 to chase the bishop.',
      'Do not recapture on d5 with the knight: that allows Nxf7.',
    ],
    pawnStructureNote:
      'The centre opens quickly. After ...d5 and the exchanges Black gets an extra pawn but White gets active pieces, so be ready to give the pawn back and play solidly.',
    commonMistakes: [
      'Recapturing 5...Nxd5? and falling into the Fried Liver Attack.',
      'Forgetting to defend f7, the weakest square.',
      'Taking on e4 when White can win material with Re1 or Bxf7+.',
    ],
    traps: ['blackburne-shilling'],
    aliases: ['Two Knights Defense', 'Two Knights', 'Italian Game'],
    line: `
1. e4 {White takes the centre. | plan: Play ...e5.}
1... e5 {You fight for the centre.}
2. Nf3 {White attacks e5. | plan: Defend with ...Nc6.}
2... Nc6 {Defends the pawn and develops.}
3. Bc4 {The Italian Game. The bishop aims at f7. | plan: Develop with ...Nf6. It attacks e4 and keeps f7 safe.}
3... Nf6 {The Two Knights Defense. You attack e4.}
(3... Nd4 {The Blackburne Shilling Gambit. A trap for greedy opponents. | plan: If White takes e5 with the knight, play ...Qg5! It attacks the knight and g2.}
4. Nxe5 {White takes the pawn. | plan: Play ...Qg5! It attacks the knight on e5 and the g2 pawn. | trap: blackburne-shilling}
4... Qg5 {A double attack on e5 and g2.}
5. Nxf7 {White takes again and attacks your queen and rook. | plan: Take g2 with ...Qxg2. You attack the rook and the e4 pawn.}
5... Qxg2 {Attacks the rook on h1 and the e4 pawn.}
6. Rf1 {White saves the rook. | plan: Take e4 with check: ...Qxe4+.}
6... Qxe4+ {Check! The king is stuck.}
7. Be2 {White blocks the check. | plan: Checkmate with ...Nf3#.}
7... Nf3# {Checkmate! The bishop on e2 blocks the king's escape.})
4. Ng5 {White attacks f7 twice. | plan: Strike in the centre with ...d5. It blocks the bishop's attack.}
(4. d3 {A quiet reply. | plan: Develop with ...Be7 and castle.}
4... Be7 {A solid setup.}
5. O-O {White castles. | plan: Castle too.}
5... O-O {Both kings are safe.}
6. Re1 {White develops. | plan: Play ...d6 to hold the centre.}
6... d6 {Solid. Your position is comfortable.})
(4. Nc3 {White defends e4 and develops. | plan: Take on e4 with ...Nxe4 and then play ...d5 to fork the pieces.}
4... Nxe4 {You take the pawn.}
5. Nxe4 {White takes your knight. | plan: Play ...d5. It forks the bishop and the knight.}
5... d5 {Forks the bishop on c4 and the knight on e4.}
6. Bd3 {White saves both pieces. | plan: Take the knight with ...dxe4.}
6... dxe4 {You win a piece but White takes a pawn back.}
7. Bxe4 {White takes back. | plan: Develop with ...Bd6. It protects e5 and the knight.}
7... Bd6 {Defends e5 and develops. The position is equal.})
4... d5 {Blocks the bishop and fights back. It is the only good move.}
5. exd5 {White takes. | plan: Play ...Na5, not ...Nxd5. Chase the bishop away.}
5... Na5 {The key move. It avoids the Fried Liver and attacks the bishop.}
6. Bb5+ {White gives check. | plan: Block with ...c6. Your pawn attacks the bishop.}
6... c6 {Blocks the check and attacks the bishop.}
7. dxc6 {White takes. | plan: Recapture with the b-pawn: ...bxc6.}
7... bxc6 {Recaptures and attacks the bishop.}
8. Be2 {The bishop retreats. | plan: Play ...h6. It asks the knight what it wants.}
8... h6 {Attacks the knight on g5.}
9. Nf3 {The knight retreats. | plan: Play ...e4. It attacks the knight and gains space.}
9... e4 {Attacks the knight and gains space.}
10. Ne5 {White jumps to e5. | plan: Develop with ...Bd6. It attacks the knight.}
10... Bd6 {Attacks the knight. You are doing fine.}
`,
  },
  {
    id: 'ruy-lopez-black',
    name: 'Ruy Lopez: Morphy Defense (vs Bb5)',
    eco: 'C78',
    side: 'black',
    category: 'vs-e4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      'When White pins your knight with 3.Bb5, you answer 3...a6. It asks the bishop what it wants to do. You develop sensibly, castle and get a solid game. You also learn two traps to watch for.',
    keyIdeas: [
      'Play ...a6 and, after Ba4, develop with ...Nf6 and ...Be7.',
      'Do not worry about the pin: the knight on c6 is not really in danger.',
      'Castle, support e5 with ...d6 and play for ...c5 or ...d5 later.',
    ],
    pawnStructureNote:
      'You keep a solid pawn on e5 and often play ...d6 and ...b5 to chase the bishop. White usually has more space but you have a very healthy position.',
    commonMistakes: [
      'Taking on e4 too early without checking White\'s Re1 trick.',
      'Playing ...b5 when Bxc6 followed by Nxe5 wins a pawn.',
      'Forgetting to castle.',
    ],
    traps: ['noahs-ark-trap', 'fishing-pole'],
    aliases: ['Ruy Lopez', 'Spanish Game', 'Morphy Defense', 'Ruy Lopez Black'],
    line: `
1. e4 {White takes the centre. | plan: Play ...e5.}
1... e5 {You take the centre.}
2. Nf3 {White attacks e5. | plan: Defend with ...Nc6.}
2... Nc6 {Defends the pawn.}
3. Bb5 {The Ruy Lopez. White pins the knight. | plan: Ask the bishop a question with ...a6. It is the normal reply.}
3... a6 {The Morphy Defense. The bishop must decide.}
(3... Nf6 {The Berlin Defense. Black develops and attacks e4. | plan: After castling, take on e4 with ...Nxe4.}
4. O-O {White castles. | plan: Take the pawn with ...Nxe4. It is safe and active. | trap: fishing-pole}
4... Nxe4 {You take e4.}
5. d4 {White attacks the knight. | plan: Retreat with ...Nd6.}
5... Nd6 {The knight retreats to a good square.}
6. Bxc6 {White trades. | plan: Take back with ...dxc6.}
6... dxc6 {You have a solid pawn structure.}
7. dxe5 {White wins the pawn back. | plan: Retreat with ...Nf5. It attacks the queen.}
7... Nf5 {The knight lands on a good square.}
8. Qxd8+ {White trades queens. | plan: Recapture with the king: ...Kxd8. The endgame is equal.}
8... Kxd8 {Your king is safe in the endgame.})
4. Ba4 {White keeps the pin. | plan: Develop with ...Nf6.}
(4. Bxc6 {The Exchange Variation. White trades the bishop. | plan: Recapture with the pawn: ...dxc6. You get the bishop pair.}
4... dxc6 {You get the two bishops.}
5. O-O {White castles. | plan: Play ...f6 to protect e5, then develop.}
5... f6 {Protects e5 and keeps the structure solid.}
6. d4 {White opens the centre. | plan: Take with ...exd4.}
6... exd4 {Takes the pawn.}
7. Nxd4 {White recaptures. | plan: Develop with ...c5. It kicks the knight and develops.}
7... c5 {Kicks the knight.})
4... Nf6 {Develops and attacks e4.}
(4... d6 {The Steinitz Deferred. A solid, if old-fashioned, setup. | plan: Be careful with ...b5 ideas. See the trap.}
5. d4 {White opens the centre. | plan: Play ...b5 to chase the bishop. But be ready for the trap!}
5... b5 {Attacks the bishop.}
6. Bb3 {The bishop retreats. | plan: Take with ...Nxd4. Trade a pair of knights.}
6... Nxd4 {Takes the pawn.}
7. Nxd4 {White recaptures. | plan: Take back with ...exd4.}
7... exd4 {You win a pawn.}
8. Qxd4 {White takes the pawn with the queen. This is a mistake. | plan: Play ...c5 to trap the bishop. | trap: noahs-ark-trap}
8... c5 {Attacks the queen and traps the bishop.})
5. O-O {White castles. | plan: Develop your bishop with ...Be7. It protects the king side.}
5... Be7 {Develops and prepares to castle.}
6. Re1 {White defends e4. | plan: Chase the bishop with ...b5.}
6... b5 {Attacks the bishop.}
7. Bb3 {The bishop retreats. | plan: Play ...d6. It supports e5.}
7... d6 {Supports e5 and opens the c8 bishop.}
8. c3 {White prepares d4. | plan: Castle. Your king is safe.}
8... O-O {Your king is safe.}
9. h3 {White prevents ...Bg4. | plan: Attack the bishop with ...Na5.}
9... Na5 {Attacks the bishop on b3.}
10. Bc2 {The bishop retreats. | plan: Strike in the centre with ...c5.}
10... c5 {Takes space and prepares ...Qc7.}
11. d4 {White opens the centre. | plan: Play ...Qc7. It protects e5 and develops.}
11... Qc7 {Defends e5 and develops. This is the Chigorin Variation.}
`,
  },
  {
    id: 'kings-gambit-black',
    name: "King's Gambit (vs 2.f4)",
    eco: 'C33',
    side: 'black',
    category: 'vs-e4',
    difficulty: 2,
    tags: ['aggressive', 'solid'],
    summary:
      'When White offers the pawn with 2.f4, you can accept with 2...exf4 and then hold on to it, or counter with 2...d5. The engine says accepting is good for Black. Know your plan: defend your extra pawn, stay safe and punish a hasty attack.',
    keyIdeas: [
      'Take the pawn with ...exf4. It is the main reply and it works.',
      'After Nf3 defend with ...g5, or play ...d6 for a quieter game.',
      'Beware of ...Qh4+: if White gives up castling early, you can use it.',
    ],
    pawnStructureNote:
      'You have an extra pawn on f4 which White tries to win back. Your king side is open too, so both kings need care.',
    commonMistakes: [
      'Moving the king side pawns without a plan.',
      'Giving up the extra pawn too early.',
      'Ignoring White\'s bishop on c4 attacking f7.',
    ],
    traps: [],
    aliases: ["King's Gambit", 'Kings Gambit', "King's Gambit Accepted", 'Falkbeer Counter-Gambit'],
    line: `
1. e4 {White takes the centre. | plan: Play ...e5.}
1... e5 {You take the centre.}
2. f4 {The King's Gambit. White offers a pawn. | plan: Accept it with ...exf4. It is the main reply.}
2... exf4 {You take the pawn.}
(2... d5 {The Falkbeer Counter-Gambit. You strike in the centre. | plan: After exd5, play ...e4.}
3. exd5 {White takes. | plan: Push ...e4 to gain space and attack.}
3... e4 {Gains space.}
4. d3 {White challenges. | plan: Develop with ...Nf6.}
4... Nf6 {Develops and keeps the pawn.}
5. dxe4 {White takes. | plan: Take back with ...Nxe4.}
5... Nxe4 {You recapture.}
6. Nf3 {White develops. | plan: Develop with ...Bc5.}
6... Bc5 {Develops with an attack on f2.})
3. Nf3 {White develops. | plan: Defend your pawn with ...g5.}
(3. Bc4 {The Bishop's Gambit. | plan: Play ...Qh4+. White cannot castle after this.}
3... Qh4+ {Check! White's king has to move.}
4. Kf1 {White loses the right to castle. | plan: Play ...d6 to develop and defend.}
4... d6 {Solid. You are fine.}
5. Nf3 {White attacks the queen. | plan: Move the queen with ...Qg4.}
5... Qg4 {The queen is safe and active.})
3... g5 {Protects the pawn on f4 and gains space.}
4. h4 {White attacks your g5 pawn. | plan: Push ...g4. It attacks the knight.}
4... g4 {Attacks the f3 knight.}
5. Ne5 {The knight jumps. | plan: Develop with ...Nf6. It attacks g4 and develops.}
5... Nf6 {Develops and defends the g4 pawn.}
6. Bc4 {White develops. | plan: Strike in the centre with ...d5.}
6... d5 {Attacks the bishop and the centre.}
7. exd5 {White takes. | plan: Develop with ...Bd6. It attacks the knight on e5.}
7... Bd6 {Attacks the knight on e5.}
`,
  },
  {
    id: 'pirc-defense',
    name: 'Pirc Defense',
    eco: 'B07',
    side: 'black',
    category: 'vs-e4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      'You let White build a big centre and then attack it from the side. You fianchetto your bishop on g7, castle and strike with ...c5 or ...e5. It is a flexible hypermodern opening with simple moves.',
    keyIdeas: [
      'Play ...d6, ...Nf6 and ...g6 with a fianchetto on g7.',
      'Castle early and attack the centre with ...c5 or ...e5.',
      'Do not panic when White builds a big centre: you will attack it.',
    ],
    pawnStructureNote:
      'White has pawns on e4 and d4. You have d6 and later e5 or c5. Your bishop on g7 is very strong if the centre opens.',
    commonMistakes: [
      'Allowing White a strong attack with f4 and Nf3 and Bd3 without a plan.',
      'Waiting too long to strike at the centre.',
      'Forgetting to castle.',
    ],
    traps: [],
    aliases: ['Pirc Defense', 'Pirc Defence', 'Pirc', 'Modern Defense'],
    line: `
1. e4 {White takes the centre. | plan: Play ...d6. It prepares ...Nf6 and ...g6.}
1... d6 {A flexible start. You let White build a centre.}
2. d4 {White takes the centre. | plan: Develop with ...Nf6. It attacks e4.}
2... Nf6 {Develops and attacks e4.}
3. Nc3 {White defends e4. | plan: Play ...g6. You will fianchetto the bishop.}
3... g6 {Prepares the fianchetto.}
4. Nf3 {White develops. | plan: Develop the bishop with ...Bg7.}
(4. f4 {The Austrian Attack. White goes for a big attack. | plan: Develop with ...Bg7 and castle. Be ready for e5.}
4... Bg7 {Develops the bishop.}
5. Nf3 {White develops. | plan: Castle. Your king is safe.}
5... O-O {Your king is safe.}
6. Bd3 {White develops. | plan: Develop with ...Na6. Then strike at the centre with ...c5.}
6... Na6 {Prepares ...c5.}
7. O-O {White castles. | plan: Strike with ...c5.}
7... c5 {You counterattack in the centre.})
4... Bg7 {The bishop controls the long diagonal.}
5. Be2 {White develops. | plan: Castle to get your king safe.}
5... O-O {Your king is safe.}
6. O-O {White castles. | plan: Play ...c6. It prepares ...Qc7 and ...e5.}
6... c6 {Prepares ...e5 and gives the queen the c7 square.}
7. a4 {White gains queen side space. | plan: Develop with ...Nbd7.}
7... Nbd7 {Develops and prepares ...e5.}
8. Re1 {White develops. | plan: Strike the centre with ...e5. You have equal chances.}
8... e5 {You strike at the centre.}
`,
  },
]
