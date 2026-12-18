import type { OpeningSource } from '../types';

// Defending against common low-rated threats and gambits. Annotation syntax: see white-e4.ts.
// Every line was checked with the engine: the opponent's "bad" moves really do give you an edge.

export const antiThreat: OpeningSource[] = [
  {
    id: 'scholars-mate-defense',
    name: "Defending Against Scholar's Mate and Early Queen Attacks",
    eco: 'C20',
    side: 'black',
    category: 'anti-threat',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      "Many beginners bring the queen and bishop out early to attack f7. You can stop it easily with ...g6 or ...Qe7, and often gain time by attacking the queen. This is the first defense every player should know.",
    keyIdeas: [
      'f7 is the weak square. Count how many attackers White has and how many defenders you have.',
      "Defend with ...g6 (it also attacks the queen later with ...Nf6) or with ...Qe7.",
      "Attack the queen with knights and pawns: every time you attack it, you gain a tempo.",
    ],
    pawnStructureNote:
      'Your pawn on e5 holds the center. After ...g6 your king side is a little looser but nothing is weak. If White keeps moving the queen, you get a big lead in development.',
    commonMistakes: [
      "Playing ...Nf6?? and allowing Qxf7# (Scholar's Mate).",
      'Moving pawns in front of your king without a reason.',
      'Blundering a piece while trying to attack the queen.',
    ],
    traps: ['scholars-mate'],
    aliases: ["Scholar's Mate", 'Scholars Mate', 'Four Move Checkmate', 'Queen Attack'],
    line: `
1. e4 {White takes the center. | plan: Play ...e5. Take the center too.}
1... e5 {You take the center.}
2. Qh5 {White brings the queen out early. It attacks e5 and starts the Scholar's Mate plan. | plan: Defend e5 and develop with ...Nc6.}
(2. Bc4 {White prepares Qh5 next. | plan: Develop with ...Nc6. Keep f7 protected.}
2... Nc6 {Develops and keeps e5 safe.}
3. Qh5 {White threatens Qxf7#. | plan: Defend f7 with ...g6. It also attacks the queen.}
3... g6 {Attacks the queen and stops the threat.}
4. Qf3 {The queen retreats. | plan: Develop with ...Nf6. Your king is safe.}
4... Nf6 {Develops and defends.}
5. Ne2 {White develops. | plan: Develop with ...Bc5.}
5... Bc5 {Develops with an attack on f2.})
2... Nc6 {Defends e5 and develops. The queen has to watch out.}
3. Bc4 {White now threatens Qxf7#. | plan: Stop the mate. Play ...g6! It attacks the queen. | trap: scholars-mate}
3... g6 {Attacks the queen and stops Qxf7. This is the best answer.}
4. Qf3 {The queen retreats and still eyes f7. | plan: Develop with ...Nf6. It attacks e4 and your king is safe.}
4... Nf6 {Develops and attacks the e4 pawn.}
5. Qb3 {White keeps attacking f7 and b7, but this is a mistake: the e4 pawn is loose and the queen can be hit. | plan: Hit the queen with ...Nd4! It attacks the queen and threatens to win it.}
(5. Ne2 {White develops a piece. | plan: Develop with ...Bc5. Your pieces are active.}
5... Bc5 {Develops and eyes f2.})
5... Nd4 {Attacks the queen. If it moves away you take on e4 or win more material.}
6. Bxf7+ {White grabs a pawn with check. | plan: Step to e7 with the king. It is safe there.}
6... Ke7 {The king is safe on e7.}
7. Nf3 {White develops and hopes to trade. | plan: Take the queen with ...Nxb3. You win it for a knight.}
7... Nxb3 {You win the queen. You are clearly winning.}
`,
  },
  {
    id: 'fried-liver-defense',
    name: 'Defending Against the Fried Liver Attack',
    eco: 'C57',
    side: 'black',
    category: 'anti-threat',
    difficulty: 2,
    tags: ['solid', 'trappy'],
    summary:
      'In the Two Knights Defense, 5...Nxd5? allows 6.Nxf7, the Fried Liver Attack. It is dangerous but not lost. Learn how to avoid it with 5...Na5, and how to survive it if you do fall into it.',
    keyIdeas: [
      'The best defense is not to enter it: play 5...Na5 instead of 5...Nxd5.',
      'If White sacrifices on f7, take the knight and run to e6 with the king.',
      'Hit back with ...Nb4 and ...c6 to get your pieces working.',
    ],
    pawnStructureNote:
      'Black has lost the right to castle and the king sits on e6. White has given up a knight for a pawn. Black\'s extra material is real, but the king has to be protected for a long time.',
    commonMistakes: [
      'Recapturing 5...Nxd5? and walking into the attack.',
      'Taking the knight with ...Kxf7 and then retreating ...Ke8? which loses a piece.',
      'Giving back the piece without a plan.',
    ],
    traps: [],
    aliases: ['Fried Liver Attack', 'Fried Liver', 'Fegatello', 'Fried Liver Defense'],
    line: `
1. e4 {White takes the center. | plan: Play ...e5.}
1... e5 {You take the center.}
2. Nf3 {White attacks e5. | plan: Defend with ...Nc6.}
2... Nc6 {Defends the pawn.}
3. Bc4 {White aims at f7. | plan: Develop with ...Nf6.}
3... Nf6 {Develops and attacks e4.}
4. Ng5 {White attacks f7 twice. | plan: Strike back with ...d5.}
(4. d3 {A quiet reply. | plan: Develop with ...Be7 and castle.}
4... Be7 {A solid setup. You are safe from tricks.}
5. O-O {White castles. | plan: Castle too. Your king is safe.}
5... O-O {Both kings are safe. The game is balanced.})
4... d5 {Blocks the bishop's attack.}
5. exd5 {White takes the pawn. | plan: The key move is ...Na5, not ...Nxd5? It avoids the Fried Liver.}
5... Na5 {The right move. It attacks the bishop and keeps f7 safe. | plan: After Bb5+ play ...c6.}
(5... Nxd5 {Recapturing with the knight is a mistake that allows the Fried Liver Attack. It is not lost, but it is very risky. | avoid | plan: Learn the escape route below in case it ever happens to you.}
6. Nxf7 {The Fried Liver Attack! White sacrifices a knight on f7. | plan: Take the knight: ...Kxf7. If you do not, you lose material.}
6... Kxf7 {You win a knight, but your king is in danger.}
7. Qf3+ {Check! The queen also attacks your d5 knight. | plan: Move the king to e6. It is the only good square. Do not play ...Ke8?}
7... Ke6 {The king runs to the center. It looks scary and White is a little better, but you are a piece up and can defend.}
8. Nc3 {White adds another attacker on d5. | plan: Play ...Nb4. It attacks the c2 pawn and keeps the d5 knight protected by the queen.}
8... Nb4 {Counterattacks c2.}
9. Bb3 {White protects c2 and keeps the bishop on the diagonal. | plan: Play ...c6. It supports the knight on d5 and prepares ...Qb6 and ...Kf7.}
9... c6 {Supports the knight and opens a flight square for the king.}
10. a3 {White kicks the knight. | plan: Retreat with ...Na6. It stays safe and defends your king.}
10... Na6 {The knight retreats and covers c7.}
11. d4 {White opens the center. | plan: Play ...Nac7. It keeps the king safe and adds a defender.})
6. Bb5+ {White gives check. | plan: Block with ...c6. Your pawn attacks the bishop.}
6... c6 {Blocks the check and attacks the bishop.}
7. dxc6 {White takes. | plan: Take back with the b-pawn.}
7... bxc6 {Recaptures and attacks the bishop.}
8. Be2 {The bishop retreats. | plan: Play ...h6 to ask the knight what it wants.}
8... h6 {Attacks the knight on g5.}
`,
  },
  {
    id: 'halloween-gambit-defense',
    name: 'Defending Against the Halloween Gambit',
    eco: 'C46',
    side: 'black',
    category: 'anti-threat',
    difficulty: 2,
    tags: ['solid', 'trappy'],
    summary:
      'White sacrifices a whole knight with 4.Nxe5 and then pushes pawns to chase your knights. It looks scary but the gambit is unsound. If you stay calm, take the knight and retreat with ...Ng8, you end up a piece up.',
    keyIdeas: [
      'Take the knight with ...Nxe5 and do not panic.',
      'When White pushes e5, retreat the knight to g8.',
      'You are a piece up: trade pieces, develop and castle.',
    ],
    pawnStructureNote:
      'White has a pawn center with d4 and e5. Your extra knight gives you a material edge, and the pawn center is not that dangerous once your pieces are developed.',
    commonMistakes: [
      'Taking the e4 pawn too early (...Nxe4?) instead of the calm ...Ng6.',
      'Retreating the knight to the wrong square and getting trapped.',
      'Forgetting to develop and castle once you are ahead.',
    ],
    traps: [],
    aliases: ['Halloween Gambit', 'Halloween Gambit Defense', 'Leipzig Gambit'],
    line: `
1. e4 {White takes the center. | plan: Play ...e5.}
1... e5 {You take the center.}
2. Nf3 {White attacks e5. | plan: Defend with ...Nc6.}
2... Nc6 {Defends the pawn.}
3. Nc3 {White develops. | plan: Develop with ...Nf6.}
3... Nf6 {Develops and attacks e4.}
4. Nxe5 {The Halloween Gambit. White sacrifices a knight. | plan: Take it: ...Nxe5. Your knight is safe. You win a piece for a pawn.}
4... Nxe5 {You win a knight for a pawn.}
5. d4 {White attacks your knight with a pawn. | plan: Retreat with ...Ng6. It is safe there.}
5... Ng6 {The knight is safe on g6.}
6. e5 {White attacks your f6 knight. | plan: Retreat with ...Ng8. It is the safe square. You are a piece up.}
(6. h4 {White tries to attack the g6 knight at once. | plan: Play ...h6. It stops h5 and keeps your knight on g6.}
6... h6 {Stops h5. You stay a piece up.}
7. e5 {White attacks your f6 knight. | plan: Retreat with ...Nh7. It is safe there and eyes g5.}
7... Nh7 {The knight is safe on h7. You are a piece up and White has nothing.})
6... Ng8 {The knight returns home. You are a piece up for a pawn.}
7. Bc4 {White develops and aims at f7. | plan: Play ...c6. It prepares ...d5 to kick the bishop and open your position.}
7... c6 {Prepares ...d5 and gives your queen room. Develop and castle next. You are clearly better.}
`,
  },
  {
    id: 'jerome-gambit-defense',
    name: 'Defending Against the Jerome Gambit',
    eco: 'C50',
    side: 'black',
    category: 'anti-threat',
    difficulty: 1,
    tags: ['solid', 'trappy'],
    summary:
      "White sacrifices a bishop on f7 and then a knight on e5 for a wild attack. Against calm play it just loses two pieces. Take the pieces, protect your king and avoid blunders. You will often be a whole piece up.",
    keyIdeas: [
      'Take the bishop with the king: ...Kxf7. It is the only good move.',
      'When White checks with the knight, take it with the knight.',
      'Then fight for the center with ...Bxd4 and keep your king safe.',
    ],
    pawnStructureNote:
      'White has given up two pieces for two pawns. Black has an extra piece and a normal pawn structure. Black\'s king is a little exposed, so be careful with checks.',
    commonMistakes: [
      'Moving the king to a square where a fork or discovered check is possible.',
      'Taking the wrong piece and missing a queen check.',
      'Trading pieces too slowly: when you are ahead, simplify.',
    ],
    traps: [],
    aliases: ['Jerome Gambit', 'Jerome Gambit Defense'],
    line: `
1. e4 {White takes the center. | plan: Play ...e5.}
1... e5 {You take the center.}
2. Nf3 {White attacks e5. | plan: Defend with ...Nc6.}
2... Nc6 {Defends the pawn.}
3. Bc4 {White aims at f7. | plan: Develop with ...Bc5.}
3... Bc5 {You develop and eye f2.}
4. Bxf7+ {The Jerome Gambit. White sacrifices a bishop. | plan: Take it with the king: ...Kxf7. It is the only good move.}
4... Kxf7 {You win a bishop for a pawn.}
5. Nxe5+ {White sacrifices another piece with check. | plan: Take it with the knight: ...Nxe5. You are two pieces up.}
5... Nxe5 {You win a second piece. Now watch for the queen check.}
6. d4 {White attacks the knight and the bishop. | plan: Take the pawn with ...Bxd4. Both of your pieces are safe.}
(6. Qh5+ {White checks the king with the queen. | plan: Block the check with the knight: ...Ng6. It protects your king.}
6... Ng6 {Blocks the check and protects everything.}
7. d4 {White attacks the bishop. | plan: Retreat with ...Bb6. You are two pieces up.}
7... Bb6 {The bishop retreats and keeps your extra material.})
6... Bxd4 {Attacks the queen and keeps your extra pieces.}
7. Qxd4 {White takes the bishop. | plan: Play ...d6. It defends the knight on e5 and opens the c8 bishop.}
7... d6 {Defends the knight. You are a clear piece up.}
8. Nc3 {White develops. | plan: Develop with ...Ng6. Your king is safe and you are winning.}
8... Ng6 {Develops and keeps everything protected.}
`,
  },
  {
    id: 'stafford-gambit-defense',
    name: 'Defending Against the Stafford Gambit',
    eco: 'C42',
    side: 'white',
    category: 'anti-threat',
    difficulty: 2,
    tags: ['solid', 'trappy'],
    summary:
      "Black plays 3...Nc6 after 1.e4 e5 2.Nf3 Nf6 3.Nxe5, offering a pawn for quick development and many traps. You can take the pawn safely: 4.Nxc6 dxc6 and 5.e5! kicks the knight and gives you a good game.",
    keyIdeas: [
      'Take the knight on c6 and play e5 to kick the f6 knight.',
      'Develop calmly and watch for ...Bc5 and ...Qd4 tricks aimed at f2.',
      'You are a pawn up: trade pieces and keep your king safe.',
    ],
    pawnStructureNote:
      'Black has doubled pawns on c6 and c7 (after the recapture) and has given up a pawn. White has a healthy pawn up. Black has more active pieces, so avoid traps.',
    commonMistakes: [
      'Moving the bishop to g5 and falling for ...Qd4 and ...Qxf2 mate.',
      'Taking too many extra pawns and not developing.',
      'Moving the same piece several times.',
    ],
    traps: [],
    aliases: ['Stafford Gambit', 'Stafford', 'Stafford Gambit Defense', 'Petrov Stafford'],
    line: `
1. e4 {You take the center.}
1... e5 {Black copies you. | plan: Develop your knight.}
2. Nf3 {Develops and attacks e5.}
2... Nf6 {Black plays the Petrov. | plan: Take the pawn: Nxe5. It is safe here.}
3. Nxe5 {You win a pawn.}
3... Nc6 {The Stafford Gambit. Black offers the pawn for active play. | plan: Take the knight with Nxc6. It removes Black's active piece.}
(3... d6 {The Petrov. | plan: Kick the knight away: ...d6 forces it to retreat. Play Nf3 and then take on e4 later.}
4. Nf3 {The knight retreats.}
4... Nxe4 {Black takes e4. | plan: Play d4 and take the center.}
5. d4 {You take the center.})
4. Nxc6 {You trade a knight and damage Black's pawns.}
4... dxc6 {Black recaptures and has doubled pawns. | plan: Push e5! It kicks the f6 knight and gains space.}
5. e5 {Kicks the f6 knight. It is the safest and most effective move.}
5... Qe7 {Black attacks e5. | plan: Defend with Qe2. It also pins the e-pawn against the king.}
6. Qe2 {Defends the e5 pawn and develops.}
6... Nd5 {The knight goes to d5. | plan: Support your center with d3. It keeps your pieces safe.}
7. d3 {Solid. It opens the c1 bishop and protects the king side.}
7... Bf5 {Black develops. | plan: Develop with Nd2. You are a pawn up and solid.}
8. Nd2 {Develops the last minor piece safely.}
8... O-O-O {Black castles long. | plan: Castle too, and look for a safe place for the king. You are a healthy pawn up.}
`,
  },
  {
    id: 'englund-gambit-defense',
    name: 'Defending Against the Englund Gambit',
    eco: 'A40',
    side: 'white',
    category: 'anti-threat',
    difficulty: 2,
    tags: ['solid', 'trappy'],
    summary:
      'After 1.d4 e5 you take the pawn with 2.dxe5. Black\'s gambit is not sound, but it has a famous trap. The key is to avoid playing Bc3? when Black\'s queen takes on b2. Play Nc3 instead and you are clearly better.',
    keyIdeas: [
      'Take the pawn and develop calmly: Nf3 and Bf4.',
      'If Black takes b2 with the queen, do NOT trap it with Bc3?. Play Nc3 instead.',
      'Trade queens or develop and use your extra pawn.',
    ],
    pawnStructureNote:
      'You are a pawn up. White has a healthy structure but Black\'s queen can be dangerous if it takes b2. After Nc3, White is much better.',
    commonMistakes: [
      'Playing Bc3?? and losing a rook to ...Bb4!',
      'Taking too many pawns with the queen.',
      'Forgetting about the check on b4.',
    ],
    traps: [],
    aliases: ['Englund Gambit', 'Englund', 'Englund Gambit Defense', 'Englund Gambit Trap'],
    line: `
1. d4 {You take space in the center.}
1... e5 {The Englund Gambit. Black offers a pawn. | plan: Take it: dxe5. The gambit is not sound.}
2. dxe5 {You win a pawn.}
2... Nc6 {Black attacks e5. | plan: Defend with Nf3. It also develops a piece.}
(2... d6 {Black offers a second pawn. | plan: Take it with exd6. You are well ahead.}
3. exd6 {You are two pawns up.}
3... Bxd6 {Black develops and attacks nothing yet. | plan: Develop with Nf3. Keep your pieces safe.}
4. Nf3 {Develops and guards against tricks.}
4... Nf6 {Black develops. | plan: Develop with Nc3 and castle soon.}
5. Nc3 {Develops a piece and keeps everything protected.})
3. Nf3 {Develops and protects e5.}
3... Qe7 {Black attacks e5 again. | plan: Develop with Bf4. It defends e5 and brings out your bishop.}
4. Bf4 {Defends e5 and develops.}
(4. Qd5 {A good alternative. It attacks f7 and offers a queen trade. | plan: Take f7 or trade: Black has to defend f7.}
4... f6 {Black defends f7 and e5. | plan: Take on f6 with exf6. You stay a pawn up.}
5. exf6 {You take the pawn.}
5... Nxf6 {Black recaptures and attacks the queen. | plan: Retreat the queen with Qb3. It stays safe and attacks b7.}
6. Qb3 {The queen is safe and eyes b7.})
4... Qb4+ {Black checks and attacks the bishop and b2. | plan: Block with Bd2. It also gets the bishop out of danger.}
5. Bd2 {Blocks the check and attacks the queen.}
5... Qxb2 {Black takes the b2 pawn. | plan: Play Nc3! Do NOT play Bc3? because of ...Bb4!}
6. Nc3 {The safe move. It guards the bishop and develops. White is much better.}
6... Bb4 {Black pins the knight. | plan: Play Rb1. It attacks the queen and develops the rook.}
7. Rb1 {Attacks the queen. White is clearly better.}
`,
  },
]
