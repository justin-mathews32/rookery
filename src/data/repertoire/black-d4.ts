import type { OpeningSource } from '../types';

// Black repertoire against 1.d4 and 1.c4 queen-pawn systems. You play Black, so White moves need a "plan:".
// Annotation syntax: see white-e4.ts.

export const blackD4: OpeningSource[] = [
  {
    id: 'queens-gambit-declined-black',
    name: "Queen's Gambit Declined",
    eco: 'D37',
    side: 'black',
    category: 'vs-d4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      "You answer 1.d4 d5 2.c4 with ...e6 and keep your centre pawn. It is very solid and gives you easy development. The only challenge is your light-squared bishop, which you free with ...c6 and ...dxc4 or ...b6 ideas. Includes the Elephant Trap.",
    keyIdeas: [
      'Keep the d5 pawn with ...e6, then develop ...Nf6, ...Be7 and castle.',
      'Free your light-squared bishop with ...dxc4 and ...c5 or ...c6.',
      'Watch for the Elephant Trap if White grabs the d5 pawn too early.',
    ],
    pawnStructureNote:
      'Your pawns on d5 and e6 form a solid centre. White has more space but your position has no weaknesses. The c8 bishop is the piece to free.',
    commonMistakes: [
      'Playing ...dxc4 too early and then not knowing how to develop.',
      'Leaving the c8 bishop locked behind your own pawns for the whole game.',
      'Forgetting to castle.',
    ],
    traps: ['elephant-trap'],
    aliases: ["Queen's Gambit Declined", 'Queens Gambit Declined', 'QGD'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...d5 to take the centre too.}
1... d5 {You take the centre.}
2. c4 {The Queen's Gambit. White attacks your d5 pawn. | plan: Defend d5 solidly with ...e6.}
2... e6 {Declines the pawn and keeps a solid centre.}
3. Nc3 {White develops. | plan: Develop with ...Nf6. It adds a defender to d5.}
3... Nf6 {Develops and guards d5.}
4. Bg5 {White pins your knight. | plan: Unpin with ...Be7.}
(4. cxd5 {The Exchange Variation. | plan: Recapture with ...exd5. Then your light bishop is free to go to f5 or g4.}
4... exd5 {You recapture and open the c8 bishop.}
5. Bg5 {White pins your knight. | plan: Unpin with ...Be7.}
5... Be7 {Breaks the pin.}
6. e3 {White develops. | plan: Develop with ...Nbd7.}
6... Nbd7 {Solid development.}
7. Bd3 {White develops. | plan: Castle. Your king is safe.}
7... O-O {Your king is safe.}
8. Qc2 {White develops. | plan: Play ...c6. It supports d5 and makes your pawn structure solid.}
8... c6 {Solid. It supports d5 and gives you a healthy structure.})
4... Be7 {Breaks the pin and prepares to castle.}
(4... Nbd7 {A trickier move that sets the Elephant Trap. | plan: If White takes on d5 with the knight, watch what happens next.}
5. cxd5 {White takes. | plan: Take back with the pawn: ...exd5.}
5... exd5 {You recapture.}
6. Nxd5 {White grabs the pawn. This is a mistake! | plan: Take with ...Nxd5. White thinks you are in trouble. | trap: elephant-trap}
6... Nxd5 {You take the knight and the bishop on g5 attacks your queen.}
7. Bxd8 {White takes your queen. | plan: Check with ...Bb4+. This wins the queen back.}
7... Bb4+ {A check that also attacks the queen.}
8. Qd2 {White blocks the check. | plan: Take the queen with ...Bxd2+.}
8... Bxd2+ {You take the queen.}
9. Kxd2 {White recaptures. | plan: Take the bishop with ...Kxd8. You are a piece up.}
9... Kxd8 {You are a piece up.})
5. e3 {White solidifies. | plan: Castle. Your king will be safe.}
5... O-O {Your king is safe.}
6. Nf3 {White develops. | plan: Play ...Nbd7. It develops and prepares ...c6.}
6... Nbd7 {Develops and prepares ...c6.}
7. Rc1 {White develops. | plan: Play ...c6. It supports d5 and prepares ...dxc4.}
7... c6 {Solid. It supports d5.}
8. Bd3 {White develops. | plan: Take the pawn with ...dxc4. This frees your bishop.}
8... dxc4 {You release the tension and free the c8 bishop.}
9. Bxc4 {White recaptures. | plan: Play ...Nd5. It trades pieces and relieves your position.}
9... Nd5 {Trades off White's pieces and eases your position.}
`,
  },
  {
    id: 'slav-defense',
    name: 'Slav Defense',
    eco: 'D15',
    side: 'black',
    category: 'vs-d4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      'You answer the Queen\'s Gambit with 2...c6. It supports d5 with a pawn and keeps your light-squared bishop free to go to f5 before you play ...e6. Many strong players use it and the plans are simple.',
    keyIdeas: [
      'Support d5 with ...c6 and develop with ...Nf6.',
      'Play ...dxc4 and put the bishop on f5 before you play ...e6.',
      'Develop all your pieces, castle and play on the queen side.',
    ],
    pawnStructureNote:
      'You have pawns on c6 and d5, with the bishop outside. White often keeps a central pawn structure with e3 or e4. You are solid and easy to defend.',
    commonMistakes: [
      'Playing ...e6 before ...Bf5, which locks in your bishop.',
      'Taking c4 and then trying to hold the pawn with ...b5.',
      'Forgetting about e4 breaks from White.',
    ],
    traps: [],
    aliases: ['Slav Defense', 'Slav Defence', 'Slav'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...d5.}
1... d5 {You take the centre.}
2. c4 {The Queen's Gambit. | plan: Support d5 with ...c6. This is the Slav.}
2... c6 {Supports d5 and keeps the c8 bishop free.}
3. Nf3 {White develops. | plan: Develop with ...Nf6.}
3... Nf6 {Develops and guards d5.}
4. Nc3 {White develops. | plan: Take the pawn with ...dxc4. Then put your bishop on f5.}
(4. e3 {A quiet move. | plan: Develop your bishop with ...Bf5.}
4... Bf5 {Develops the bishop outside.}
5. Nc3 {White develops. | plan: Play ...e6 to solidify.}
5... e6 {Solid. It guards d5 and opens the f8 bishop.}
6. Nh4 {White attacks the bishop. | plan: Retreat with ...Bg6. After Nxg6 take with the h-pawn.}
6... Bg6 {The bishop is safe.}
7. Nxg6 {White trades. | plan: Take back with ...hxg6. You get the half-open h-file.}
7... hxg6 {A healthy structure and an open h-file.})
4... dxc4 {You take the pawn. White will try to take it back.}
5. a4 {White stops ...b5 so he can win the pawn back. | plan: Develop the bishop with ...Bf5. It is the point of the Slav.}
5... Bf5 {The bishop gets out before ...e6.}
6. e3 {White opens the f1 bishop. | plan: Play ...e6 to solidify.}
6... e6 {Solid. The bishop is safe outside the pawn chain.}
7. Bxc4 {White takes the pawn back. | plan: Develop with ...Bb4. It pins the knight.}
7... Bb4 {Pins the c3 knight.}
8. O-O {White castles. | plan: Develop with ...Nbd7.}
8... Nbd7 {Develops the last minor piece.}
9. Qe2 {White develops. | plan: Retreat the bishop with ...Bg6. It stays safe from e4.}
9... Bg6 {The bishop is safe and eyes the b1-h7 diagonal.}
10. e4 {White takes space. | plan: Castle. Your king is safe.}
10... O-O {Your king is safe. You are comfortable.}
`,
  },
  {
    id: 'kings-indian-defense',
    name: "King's Indian Defense",
    eco: 'E70',
    side: 'black',
    category: 'vs-d4',
    difficulty: 3,
    tags: ['aggressive', 'positional'],
    summary:
      'You let White build a big centre, fianchetto your bishop on g7, castle and attack the centre with ...e5. It leads to dynamic games with attacks on both sides. Strong at club level because many opponents misplay it.',
    keyIdeas: [
      'Play ...Nf6, ...g6, ...Bg7, ...d6 and castle quickly.',
      'Strike in the centre with ...e5 or ...c5 at the right time.',
      'If White closes the centre, attack on the king side with ...f5.',
    ],
    pawnStructureNote:
      'White has more space in the centre. You have a solid king and the powerful g7 bishop. If the centre opens, your bishop becomes strong, and if it closes, you attack on the king side.',
    commonMistakes: [
      'Not striking in the centre and letting White squeeze you.',
      'Attacking on the king side without preparation.',
      'Forgetting about White\'s attack on the queen side.',
    ],
    traps: [],
    aliases: ["King's Indian Defense", "King's Indian", 'KID', 'Kings Indian'],
    line: `
1. d4 {White takes space in the centre. | plan: Develop with ...Nf6.}
1... Nf6 {Develops and controls e4.}
2. c4 {White takes more space. | plan: Play ...g6. It prepares the fianchetto.}
2... g6 {Prepares the fianchetto.}
3. Nc3 {White develops. | plan: Develop the bishop with ...Bg7.}
(3. g3 {The Fianchetto Variation. White copies you. | plan: Fianchetto your bishop too: ...Bg7.}
3... Bg7 {The bishop eyes the long diagonal.}
4. Bg2 {White develops. | plan: Castle to get your king safe.}
4... O-O {Your king is safe.}
5. Nc3 {White develops. | plan: Play ...d6.}
5... d6 {Solid. It controls e5 and gives the c8 bishop room.}
6. Nf3 {White develops. | plan: Develop with ...Nbd7. It prepares ...e5.}
6... Nbd7 {Prepares ...e5.}
7. O-O {White castles. | plan: Strike the centre with ...e5.}
7... e5 {You take the centre.})
3... Bg7 {The bishop aims at the centre.}
4. e4 {White builds a big centre. | plan: Play ...d6 and castle.}
4... d6 {Solid. It controls e5.}
5. Nf3 {White develops. | plan: Castle. Your king is safe.}
(5. f3 {The Samisch Variation. White defends e4 and prepares Be3. | plan: Castle and then play ...e5.}
5... O-O {Your king is safe.}
6. Be3 {White develops. | plan: Strike with ...e5.}
6... e5 {You take the centre.}
7. Nge2 {White develops. | plan: Play ...c6. It prepares ...d5 or ...Qa5.}
7... c6 {Solid. It prepares ...d5 or ...Qa5 and covers d5.}
8. Qd2 {White prepares castling long. | plan: Develop with ...Nbd7.}
8... Nbd7 {Develops the last minor piece and prepares ...e5.})
5... O-O {Your king is safe.}
6. Be2 {White develops. | plan: Strike the centre with ...e5.}
6... e5 {You challenge the centre. This is the main idea.}
7. O-O {White castles. | plan: Develop with ...Nc6.}
7... Nc6 {Develops and pressures d4.}
8. d5 {White closes the centre. | plan: Kick the knight away with ...Ne7. It heads for the king side.}
8... Ne7 {The knight goes to e7 and prepares ...f5.}
9. Ne1 {White prepares f3 and Nd3. | plan: Develop with ...Nd7. It prepares ...f5.}
9... Nd7 {Prepares the king side attack with ...f5.}
10. Be3 {White develops. | plan: Play ...f5. This is the king side attack you were preparing.}
10... f5 {You attack on the king side.}
`,
  },
  {
    id: 'englund-gambit',
    name: 'Englund Gambit',
    eco: 'A40',
    side: 'black',
    category: 'vs-d4',
    difficulty: 2,
    tags: ['aggressive', 'trappy'],
    summary:
      'A surprise weapon: after 1.d4 you play 1...e5!? offering a pawn. If White falls for the Englund trap with 6.Bc3? you win a rook. The engine says Black is worse with best play, but at 500-1000 many players do not know the right answers.',
    keyIdeas: [
      'Offer the e5 pawn and develop quickly with ...Nc6 and ...Qe7.',
      'If White plays Bf4 and Bd2, win the b2 pawn with the queen.',
      'Watch for the trap: if White plays Bc3, ...Bb4! pins it and wins big.',
    ],
    pawnStructureNote:
      'You are a pawn down for a while, but White\'s queen side can become weak after ...Qxb2. If White plays well, you are worse. Use it as a surprise weapon.',
    commonMistakes: [
      'Moving the queen early without checking White\'s threats.',
      'Not knowing the trap and just losing a pawn for nothing.',
      'Playing it against strong opponents who know the right answer.',
    ],
    traps: ['englund-trap'],
    aliases: ['Englund Gambit', 'Englund', 'Englund Gambit Trap'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...e5!? This is the Englund Gambit.}
1... e5 {A surprise gambit. You offer the e5 pawn.}
2. dxe5 {White takes the pawn. | plan: Develop with ...Nc6. It attacks the e5 pawn.}
2... Nc6 {Attacks the pawn and develops.}
3. Nf3 {White defends the pawn. | plan: Play ...Qe7. It attacks e5 and eyes b4.}
3... Qe7 {Attacks e5 and prepares ...Qb4+.}
4. Bf4 {White defends the pawn. | plan: Check with ...Qb4+. It attacks the bishop and b2.}
(4. Qd5 {White attacks f7 and offers a queen trade. | plan: Play ...f6! to defend e5 and stay alive.}
4... f6 {Defends e5 and keeps the position closed.}
5. exf6 {White takes. | plan: Recapture with ...Nxf6. It attacks the queen.}
5... Nxf6 {Attacks the queen and develops.})
4... Qb4+ {Check! The queen also attacks the bishop on f4 and b2.}
5. Bd2 {White blocks the check. | plan: Take the pawn with ...Qxb2.}
5... Qxb2 {You take a pawn and attack the a1 rook.}
6. Bc3 {White tries to trap your queen. | plan: Play ...Bb4! It pins the bishop. | trap: englund-trap}
(6. Nc3 {The best reply. It stops your queen from being trapped. | plan: Develop with ...Bb4. You are worse but have active pieces.}
6... Bb4 {Develops with threats. White is better, but you have active play.})
6... Bb4 {The trap! The bishop on c3 is pinned to the king.}
7. Qd2 {White tries to break the pin. | plan: Take the bishop with ...Bxc3. White cannot take back safely.}
7... Bxc3 {You take the bishop.}
8. Nxc3 {White recaptures. | plan: Take the rook with ...Qxa1+. You win a rook.}
8... Qxa1+ {Check! You win a rook.}
`,
  },
  {
    id: 'queens-gambit-accepted-black',
    name: "Queen's Gambit Accepted",
    eco: 'D27',
    side: 'black',
    category: 'vs-d4',
    difficulty: 2,
    tags: ['solid', 'positional'],
    summary:
      'You take the c4 pawn with 2...dxc4. You usually cannot keep it, but you get easy development and an open game. Give the pawn back at the right time and you have a comfortable position.',
    keyIdeas: [
      'Take c4 and develop with ...Nf6, ...e6 and ...c5.',
      'Do not try to hold the extra pawn: give it back if needed.',
      'Free your light bishop and castle.',
    ],
    pawnStructureNote:
      'After White retakes c4, you have a healthy structure and can strike with ...c5. White gets a bit more space but you have no weaknesses.',
    commonMistakes: [
      'Trying to keep the pawn with ...b5 and getting hit by a4.',
      'Delaying ...Nf6 and ...e6 for too long.',
      'Not castling.',
    ],
    traps: [],
    aliases: ["Queen's Gambit Accepted", 'Queens Gambit Accepted', 'QGA'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...d5.}
1... d5 {You take the centre.}
2. c4 {The Queen's Gambit. | plan: Take the pawn with ...dxc4. This is the Queen's Gambit Accepted.}
2... dxc4 {You take the pawn. White will take it back.}
3. Nf3 {White develops. | plan: Develop with ...Nf6.}
(3. e3 {White takes back soon. | plan: Develop with ...Nf6.}
3... Nf6 {Develops a piece and controls e4.}
4. Bxc4 {White takes the pawn back. | plan: Play ...e6.}
4... e6 {Solid. It prepares ...c5 and frees your bishop.}
5. Nf3 {White develops. | plan: Play ...c5 to challenge the centre.}
5... c5 {You attack d4.})
3... Nf6 {Develops a piece and controls e4.}
4. e3 {White prepares to take back. | plan: Play ...e6. It prepares ...c5.}
4... e6 {Solid. It opens the f8 bishop.}
5. Bxc4 {White takes the pawn back. | plan: Strike in the centre with ...c5.}
5... c5 {You challenge d4.}
6. O-O {White castles. | plan: Play ...a6. It prepares ...b5 and gains queen side space.}
6... a6 {A useful waiting move that prepares ...b5.}
`,
  },
  {
    id: 'nimzo-indian-defense',
    name: 'Nimzo-Indian Defense',
    eco: 'E32',
    side: 'black',
    category: 'vs-d4',
    difficulty: 3,
    tags: ['solid', 'positional'],
    summary:
      'You pin White\'s knight with ...Bb4 and fight for the centre without taking space with pawns. It is one of the most respected defences to 1.d4 and teaches how pieces can control the centre.',
    keyIdeas: [
      'Pin the c3 knight with ...Bb4 so White cannot easily play e4.',
      'Castle and fight for the centre with ...d5 and ...c5.',
      'Trade your bishop for the knight if White plays a3, doubling his pawns.',
    ],
    pawnStructureNote:
      'If you trade ...Bxc3, White gets doubled pawns on the c-file. White gets the bishop pair, but you have a healthy structure and targets to attack.',
    commonMistakes: [
      'Trading your bishop too early without a reason.',
      'Not fighting for the centre with ...d5 or ...c5.',
      'Forgetting to castle.',
    ],
    traps: [],
    aliases: ['Nimzo-Indian Defense', 'Nimzo-Indian', 'Nimzo Indian', 'Nimzowitsch Indian'],
    line: `
1. d4 {White takes space in the centre. | plan: Develop with ...Nf6.}
1... Nf6 {Develops and controls e4.}
2. c4 {White takes more space. | plan: Play ...e6. It opens the bishop and prepares ...Bb4.}
2... e6 {Solid. It prepares ...Bb4.}
3. Nc3 {White develops. | plan: Pin the knight with ...Bb4. This is the Nimzo-Indian.}
3... Bb4 {The Nimzo-Indian pin. White cannot play e4 easily.}
4. e3 {White develops. | plan: Castle to get your king safe.}
(4. Qc2 {The Classical Variation. White avoids doubled pawns. | plan: Castle to get your king safe.}
4... O-O {Your king is safe.}
5. a3 {White asks the bishop. | plan: Take with ...Bxc3+. Then White retakes with the queen.}
5... Bxc3+ {You trade your bishop for the knight.}
6. Qxc3 {White recaptures. | plan: Play ...b6. It prepares ...Bb7 to fight for e4.}
6... b6 {Prepares ...Bb7.}
7. Bg5 {White develops. | plan: Develop with ...Bb7.}
7... Bb7 {The bishop eyes the long diagonal.})
4... O-O {Your king is safe.}
5. Bd3 {White develops. | plan: Strike in the centre with ...d5.}
5... d5 {You fight for the centre.}
6. Nf3 {White develops. | plan: Attack the centre with ...c5.}
6... c5 {You strike at the centre.}
7. O-O {White castles. | plan: Develop with ...Nc6.}
7... Nc6 {Develops and adds pressure on d4.}
8. a3 {White asks the bishop what it wants. | plan: Take the knight with ...Bxc3. White will have doubled pawns.}
8... Bxc3 {You take the knight and double White's pawns.}
9. bxc3 {White recaptures. | plan: Take the pawn with ...dxc4. Then take back with the bishop.}
9... dxc4 {You take the pawn.}
10. Bxc4 {White takes back. | plan: Play ...Qc7. It develops and aims at c3.}
10... Qc7 {Develops and eyes c3.}
`,
  },
  {
    id: 'london-defense-black',
    name: 'Playing Against the London System',
    eco: 'D00',
    side: 'black',
    category: 'vs-d4',
    difficulty: 1,
    tags: ['solid', 'positional'],
    summary:
      'Many players at 500-1000 play the London System: d4, Bf4, e3 and so on. You can counter it with a classical setup: ...d5, ...Nf6, ...c5 and ...Nc6 with pressure on d4 and b2. Learn the key ideas and you will feel comfortable.',
    keyIdeas: [
      'Strike at d4 with ...c5 and ...Nc6.',
      'Play ...Qb6 to attack b2 when White plays c3.',
      'Develop your own bishop and castle: you have an easy game.',
    ],
    pawnStructureNote:
      'White has a solid pawn triangle on c3, d4 and e3. You attack it with ...c5. If White closes the centre, you can play ...e6 and ...Bd6 to trade the strong bishop on f4.',
    commonMistakes: [
      'Not attacking d4 and letting White do whatever he wants.',
      'Moving your bishop to f5 and losing it to Qb3 tricks.',
      'Letting White play e4 for free.',
    ],
    traps: [],
    aliases: ['London System', 'London Opening'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...d5.}
1... d5 {You take the centre.}
2. Bf4 {The London System. White develops the bishop outside the pawns. | plan: Develop with ...Nf6.}
2... Nf6 {Develops and controls e4.}
3. e3 {White supports d4. | plan: Attack d4 with ...c5.}
(3. Nf3 {White develops first. | plan: Play ...c5. The same plan works.}
3... c5 {You attack d4 straight away.}
4. e3 {White supports d4. | plan: Develop with ...Nc6 and add more pressure.}
4... Nc6 {Another attacker on d4.})
3... c5 {You attack the base of White's centre.}
4. c3 {White supports d4. | plan: Develop with ...Nc6 to add pressure on d4.}
4... Nc6 {Another attacker on d4.}
5. Nd2 {White develops. | plan: Play ...e6 to free your light bishop and prepare ...Bd6.}
5... e6 {Solid. It opens the f8 bishop.}
6. Ngf3 {White develops. | plan: Challenge the bishop with ...Bd6.}
6... Bd6 {Offers a trade of the strong bishop.}
7. Bg3 {White keeps the bishop. | plan: Castle. Your king is safe.}
7... O-O {Your king is safe.}
8. Bd3 {White develops. | plan: Keep developing with ...Qe7 and aim for the ...e5 break.}
`,
  },
  {
    id: 'albin-countergambit',
    name: 'Albin Countergambit',
    eco: 'D08',
    side: 'black',
    category: 'vs-d4',
    difficulty: 3,
    tags: ['aggressive', 'trappy'],
    summary:
      'Against the Queen\'s Gambit you play 2...e5!? and sacrifice a pawn for a space advantage with ...d4. It sets a famous trap, the Lasker Trap. At 500-1000 it can score many quick wins.',
    keyIdeas: [
      'Strike at once with ...e5 and push ...d4 to cramp White.',
      'Develop with ...Nc6 and ...Be6 and keep the d4 pawn alive.',
      'Remember the Lasker Trap: if White plays e3 carelessly, a knight promotion wins.',
    ],
    pawnStructureNote:
      'You have a pawn on d4 that cramps White and a lead in space. White is a pawn up but often has trouble developing. If White plays carefully you may be a pawn down.',
    commonMistakes: [
      'Playing it against strong players who know how to answer it.',
      'Not developing and just pushing pawns.',
      'Forgetting to play ...Nge7 and ...Nge7-g6 ideas after ...Be6.',
    ],
    traps: ['lasker-trap'],
    aliases: ['Albin Countergambit', 'Albin Counter-Gambit', 'Albin', 'Lasker Trap'],
    line: `
1. d4 {White takes space in the centre. | plan: Play ...d5.}
1... d5 {You take the centre.}
2. c4 {The Queen's Gambit. | plan: Play the Albin: ...e5! It is a surprise gambit.}
2... e5 {The Albin Countergambit. You offer a pawn.}
3. dxe5 {White takes the pawn. | plan: Push ...d4. It cramps White and gains time.}
3... d4 {Gains space and attacks nothing yet.}
4. Nf3 {The best reply. White develops. | plan: Develop with ...Nc6. It attacks e5.}
(4. e3 {A bad move. | plan: Play ...Bb4+! White's e-pawn cannot be protected. | trap: lasker-trap}
4... Bb4+ {Check! This is the Lasker Trap.}
5. Bd2 {White blocks. | plan: Take the pawn with ...dxe3.}
5... dxe3 {You attack the bishop and the f2 pawn.}
6. Bxb4 {White takes your bishop. | plan: Play ...exf2+. Then promote to a knight.}
6... exf2+ {Check! The pawn attacks g1.}
7. Ke2 {The king steps up. | plan: Promote to a KNIGHT with ...fxg1=N+. It checks the king and attacks the queen.}
7... fxg1=N+ {A knight promotion! It checks the king and wins the queen.})
4... Nc6 {Attacks the e5 pawn and develops.}
5. g3 {White fianchettoes. | plan: Develop with ...Be6. It supports the d4 pawn.}
5... Be6 {Supports the d4 pawn.}
6. Nbd2 {White develops. | plan: Play ...Qd7. It prepares queen side castling.}
6... Qd7 {Connects the rooks and prepares long castling.}
7. Bg2 {White develops. | plan: Castle long. Your pieces are active.}
7... O-O-O {Your king is safe and your rook controls the d-file.}
`,
  },
]
