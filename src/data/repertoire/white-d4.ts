import type { OpeningSource } from '../types';

// White systems starting with 1.d4, 1.c4. Annotation syntax: see white-e4.ts.

export const whiteD4: OpeningSource[] = [
  {
    id: 'london-system',
    name: 'London System',
    eco: 'D02',
    side: 'white',
    category: 'd4',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'You play the same setup almost every game: d4, Bf4, e3, Nf3, c3 and Bd3. It is solid, easy to learn and avoids heavy theory. The key idea is to get your c1 bishop outside the pawn chain before Black locks it in.',
    keyIdeas: [
      'Play Bf4 before ...e6 so your dark-squared bishop does not get locked in behind your pawns.',
      'Build a solid pyramid with pawns on d4, e3 and c3.',
      'Develop Nf3 and Nbd2 (not Nc3), then castle and play for e4 or a calm middlegame.',
    ],
    pawnStructureNote:
      'Your pawns on c3, d4 and e3 form a solid triangle. Black usually answers with ...d5 and ...e6 or ...c5. The structure is easy to play and has no weak points.',
    commonMistakes: [
      'Forgetting about ...Qb6 attacking b2 when you play c3. Keep Qb3 or Qc1 ready.',
      'Moving the bishop to g3 too early and then losing a tempo.',
      'Never playing e4: if Black is passive, use your space and break the centre open.',
    ],
    traps: [],
    aliases: ['London System', 'London Opening'],
    line: `
1. d4 {You take space in the centre and free your queen and bishop.}
1... d5 {Black copies you. | plan: Develop your c1 bishop outside the pawn chain with Bf4. This is the London idea.}
2. Bf4 {Gets the bishop out before Black plays ...e6 and locks it in. | arrow: c1f4 green}
2... Nf6 {Black develops. This is by far the most common reply. | plan: Play e3. It supports d4 and frees your f1 bishop.}
(2... c5 {Black attacks d4 at once. | plan: Play e3 and then c3. Your pawns on d4 and e3 are solid.}
3. e3 {Solid. It defends d4 and prepares Nf3 and c3.}
3... Nc6 {Black adds pressure to d4. | plan: Play c3 to protect d4 for good.}
4. c3 {Protects d4 and prepares Qb3 if needed.}
4... Qb6 {Black attacks b2. | plan: Defend with Qb3. It also offers a queen trade.}
5. Qb3 {Defends b2 and offers a trade. | arrow: b3b6 blue}
5... c4 {Black attacks the queen. | plan: Retreat the queen to c2. It still guards the bishop and b2.}
6. Qc2 {A safe square. If Black now plays ...Bf5? you win the bishop with Qxf5.})
3. e3 {Supports d4 and opens your f1 bishop.}
3... e6 {Black solidifies. | plan: Develop your knight with Nf3.}
4. Nf3 {Develops and guards d4.}
4... Bd6 {Black attacks your bishop. | plan: Retreat with Bg3 to trade it or keep it safe.}
5. Bg3 {Keeps the bishop active and avoids a trade on your terms.}
5... O-O {Black castles. | plan: Develop your other knight with Nbd2, not Nc3. Then play c3.}
6. Nbd2 {The knight goes to d2 so the c-pawn stays free to play c3.}
6... c5 {Black attacks d4. | plan: Support d4 with c3.}
7. c3 {Solid. It supports d4.}
7... Nc6 {Black develops. | plan: Develop your bishop with Bd3 and castle.}
8. Bd3 {The bishop aims at Black's king side.}
`,
  },
  {
    id: 'queens-gambit',
    name: "Queen's Gambit",
    eco: 'D06',
    side: 'white',
    category: 'd4',
    difficulty: 2,
    tags: ['positional', 'solid'],
    summary:
      "After 1.d4 d5 you play 2.c4. It is not a real gambit: if Black takes the pawn you get it back. It fights for the centre and gives you a long-term space advantage. A classic opening with simple, healthy ideas.",
    keyIdeas: [
      'c4 attacks Black\'s d5 pawn and fights for the centre.',
      'If Black takes ...dxc4, play e3 and win the pawn back with the bishop.',
      'Develop your pieces to natural squares and castle, then look for e4.',
    ],
    pawnStructureNote:
      'If the pawn on d5 is traded, you get a central majority. If Black keeps ...e6 you often play against a solid but slightly passive position.',
    commonMistakes: [
      'Playing e4 too early without having developed pieces.',
      'Trying to keep the c4 pawn after ...dxc4: just get it back.',
      'Forgetting to develop the bishop on c1 to a good square (Bg5 or Bf4).',
    ],
    traps: [],
    aliases: ["Queen's Gambit", 'Queens Gambit', "Queen's Gambit Declined", "Queen's Gambit Accepted", 'Slav'],
    line: `
1. d4 {You take space in the centre.}
1... d5 {Black copies you. | plan: Attack the d5 pawn with c4. This is the Queen's Gambit.}
2. c4 {Attacks d5 and fights for the centre. | arrow: c2c4 green}
2... e6 {The Queen's Gambit Declined. Black protects d5 solidly. This is the most common reply. | plan: Develop with Nc3.}
(2... dxc4 {The Queen's Gambit Accepted. Black takes the pawn. | plan: Play e3. You will take the pawn back with the bishop.}
3. e3 {Opens the bishop to take c4 back.}
3... Nf6 {Black develops. | plan: Take the pawn back with Bxc4.}
4. Bxc4 {You win the pawn back and your bishop is active.}
4... e6 {Black solidifies. | plan: Develop with Nf3.}
5. Nf3 {Develops a piece.}
5... c5 {Black fights for the centre. | plan: Castle. Your king will be safe.}
6. O-O {Your king is safe.}
6... a6 {Black prepares ...b5. | plan: Play Qe2. It supports Bb3 if Black pushes ...b5.}
7. Qe2 {Prepares to meet ...b5 with Bb3.})
(2... c6 {The Slav Defense. Black supports d5 with a pawn and keeps the bishop open. | plan: Develop with Nf3.}
3. Nf3 {Develops and defends d4.}
3... Nf6 {Black develops. | plan: Develop with Nc3.}
4. Nc3 {Pressure on d5.}
4... dxc4 {Black takes the pawn. | plan: Play a4 to stop ...b5 and win the pawn back.}
5. a4 {Stops ...b5 so you can win back the pawn.}
5... Bf5 {Black develops the bishop. | plan: Play e3, then take c4 with the bishop.}
6. e3 {Opens the f1 bishop.}
6... e6 {Black solidifies. | plan: Take back on c4 with the bishop.}
7. Bxc4 {You get the pawn back.}
7... Bb4 {Black pins the knight. | plan: Castle. Your king is safe.}
8. O-O {Castling. Your king is safe and the position is comfortable.})
3. Nc3 {Develops a piece and adds pressure to d5.}
3... Nf6 {Black develops. | plan: Pin the knight with Bg5.}
4. Bg5 {Pins the f6 knight to the queen, adding pressure on d5. | arrow: g5f6 red}
4... Be7 {Black unpins. | plan: Play e3 to open the f1 bishop and solidify.}
5. e3 {Solid. It frees the f1 bishop.}
5... O-O {Black castles. | plan: Develop your knight with Nf3.}
6. Nf3 {Develops the last minor piece on the king side.}
6... h6 {Black asks the bishop what it wants to do. | plan: Retreat to h4 and keep the pin.}
7. Bh4 {Keeps the pin and the bishop safe.}
7... b6 {Black prepares ...Bb7. | plan: Trade on d5, then trade the bishop on e7 to free your position.}
8. cxd5 {Clarifies the tension.}
8... Nxd5 {Black recaptures. | plan: Trade the bishop for the bishop on e7.}
9. Bxe7 {Trades your bishop for the defender.}
9... Qxe7 {Black recaptures. | plan: Trade knights on d5 to relieve Black's cramped position, then use the c-file.}
10. Nxd5 {Simplifies.}
10... exd5 {Black recaptures. | plan: Put a rook on c1. The open c-file is yours.}
11. Rc1 {Takes the open file.}
`,
  },
  {
    id: 'colle-system',
    name: 'Colle System',
    eco: 'D05',
    side: 'white',
    category: 'd4',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'A very easy system: Nf3, e3, Bd3, c3 and Nbd2. You then aim for the e4 break to attack the centre and the king. You can play it against nearly any Black setup.',
    keyIdeas: [
      'Place the pawns on d4, e3 and c3 and the bishop on d3.',
      'Prepare the big e4 push with Nbd2 and castling.',
      'After e4, your bishop on d3 and knights aim at Black\'s king.',
    ],
    pawnStructureNote:
      'Your pawns are on c3, d4 and e3 for most of the opening. When the pawn goes to e4, you have a big centre and Black must be careful.',
    commonMistakes: [
      'Playing e4 before you are castled and ready.',
      'Forgetting about Black\'s ...c5 break and ...Qb6 pressure on b2.',
      'Trading your good bishop on d3 for no reason.',
    ],
    traps: [],
    aliases: ['Colle System', 'Colle'],
    line: `
1. d4 {You take space in the centre.}
1... d5 {Black copies you. | plan: Develop your knight with Nf3.}
2. Nf3 {Develops and controls e5.}
2... Nf6 {Black develops. | plan: Play e3 to open the bishop and support d4.}
3. e3 {Solid. It opens your f1 bishop.}
3... e6 {Black plays a solid setup. | plan: Develop your bishop to d3. It aims at Black's king side.}
(3... c5 {Black attacks d4 at once. | plan: Support d4 with c3. Do not take on c5 too early.}
4. c3 {Supports d4.}
4... Nc6 {Black develops. | plan: Develop the bishop with Bd3.}
5. Bd3 {Develops with a target on h7.}
5... Bg4 {Black pins your knight. | plan: Develop your queen's knight with Nbd2. It also prepares Qa4.}
6. Nbd2 {Develops a piece and keeps everything protected.}
6... e6 {Black solidifies. | plan: Play Qa4 to attack the bishop and pin c6. Or simply castle.}
7. Qa4 {Pins the knight on c6 and threatens Bxf3.})
4. Bd3 {Your bishop aims at the king side.}
4... c5 {Black attacks d4. | plan: Play c3. It supports d4 and prepares Nbd2.}
5. c3 {Supports d4.}
5... Nc6 {Black develops. | plan: Develop the queen's knight with Nbd2.}
6. Nbd2 {Prepares e4 and keeps c3 safe.}
6... Bd6 {Black develops. | plan: Castle. Then you can play e4 or dxc5.}
7. O-O {Your king is safe.}
7... O-O {Black castles. | plan: Take on c5 to gain a tempo and prepare e4.}
8. dxc5 {Takes a pawn and gains a tempo on the bishop.}
8... Bxc5 {Black takes back. | plan: Play e4! This is the main idea of the Colle.}
9. e4 {The big central break. Your pieces are ready.}
`,
  },
  {
    id: 'english-opening',
    name: 'English Opening',
    eco: 'A20',
    side: 'white',
    category: 'flank',
    difficulty: 2,
    tags: ['positional', 'solid'],
    summary:
      'You start with 1.c4 and keep your options open. Often the game turns into a Sicilian with colours reversed. It is flexible and has very little forced theory, a good practical choice if you want to avoid memorising.',
    keyIdeas: [
      'c4 fights for d5 and keeps the centre flexible.',
      'Develop with Nc3, Nf3 and a fianchetto with g3 and Bg2.',
      'Castle, then play d3 or d4 depending on what Black does.',
    ],
    pawnStructureNote:
      'You usually keep a pawn on c4 and then play d3 or d4. After 1...e5 it is like a Sicilian with an extra tempo for you. Pawn structure varies, so know the typical piece squares.',
    commonMistakes: [
      'Playing too slowly. Do not forget to challenge in the centre.',
      'Forgetting about ...d5 and what to do when Black grabs space.',
      'Leaving the long diagonal blocked by your own pieces.',
    ],
    traps: [],
    aliases: ['English Opening', 'English'],
    line: `
1. c4 {You control d5 and keep your options open.}
1... e5 {Black takes the centre. This is a very common reply. | plan: Develop your knight with Nc3.}
(1... c5 {The Symmetrical English. Black copies you. | plan: Develop with Nf3 and Nc3, then fianchetto with g3.}
2. Nf3 {Develops and controls the centre.}
2... Nf6 {Black develops. | plan: Develop with Nc3.}
3. Nc3 {Brings a knight out and guards e4 and d5.}
3... Nc6 {Black develops. | plan: Play g3 and Bg2, then castle.}
4. g3 {Prepares the fianchetto.}
4... g6 {Black does the same. | plan: Develop your bishop with Bg2.}
5. Bg2 {The bishop gets the long diagonal.}
5... Bg7 {Black develops. | plan: Castle. Then play d4 to open the centre.}
6. O-O {Your king is safe.}
6... O-O {Black castles. | plan: Play d4. Your pieces are ready for a central fight.}
7. d4 {Opens the centre.}
7... cxd4 {Black takes. | plan: Take back with the knight. It is centralised.}
8. Nxd4 {A strong central knight.})
(1... Nf6 {Black develops and attacks nothing yet. | plan: Develop with Nc3.}
2. Nc3 {Develops a piece and controls d5 and e4.}
2... e6 {Black prepares ...d5. | plan: Develop with Nf3.}
3. Nf3 {Develops another piece and controls the centre.}
3... d5 {Black strikes in the centre. | plan: Play d4. You have a Queen's Gambit setup.}
4. d4 {Transposes to a Queen's Gambit Declined.}
4... Be7 {Black develops. | plan: Pin the knight with Bg5 and castle.}
5. Bg5 {Pins the knight.})
2. Nc3 {Develops and controls d5 and e4.}
2... Nf6 {Black develops. | plan: Develop with Nf3.}
3. Nf3 {Develops and attacks e5.}
3... Nc6 {Black defends e5. | plan: Play g3. Your bishop will aim at the centre and the queen's side.}
4. g3 {Prepares the fianchetto.}
4... d5 {Black strikes in the centre. | plan: Take on d5. Then recapture with the bishop.}
5. cxd5 {Opens the c-file.}
5... Nxd5 {Black recaptures. | plan: Develop with Bg2. The bishop attacks the knight and the long diagonal.}
6. Bg2 {The bishop attacks the d5 knight.}
6... Nb6 {The knight retreats. | plan: Castle. Your king is safe and the rook is active.}
7. O-O {Castling puts your king in safety and activates the rook.}
7... Be7 {Black develops. | plan: Play d3. It keeps the centre solid and prepares Be3.}
8. d3 {A solid move.}
8... O-O {Black castles. | plan: Develop with Be3. Your position is comfortable and you can play for a small edge.}
9. Be3 {Develops the last minor piece.}
`,
  },
]
