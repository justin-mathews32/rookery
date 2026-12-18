// "What do I do once the opening is over?" One short plan per opening, written for 500-1000 players.
export const MIDDLEGAME_PLANS: Record<string, string> = {
  'italian-giuoco-piano':
    'Improve your worst piece: Nbd2-f1-g3, h3 and Be3 or Bg5. Then break open the center with d4 when you are ready, and keep your bishop pair.',
  'italian-two-knights':
    'In the main line you are a pawn up: castle, play d3 or d4, trade pieces and keep the extra pawn safe. If Black has weakened f7 or the king side, attack there.',
  'fried-liver-attack':
    "Keep Black's king in the center: develop every piece, open the center with d4 and look for forcing checks. Do not trade queens, the attack is the whole point.",
  'scotch-game':
    "Castle, develop your bishops (Bc4 or Be3) and use your central space. Open lines for your rooks with f4 or by trading pieces, and aim at Black's doubled pawns.",
  'vienna-game':
    'Develop with d3 and Nf3, castle, and prepare f4 to attack e5 and the f-file. If Black takes on e4, look for Qh5 tactics against f7.',
  'vienna-gambit':
    "Use your lead in development: castle quickly, keep control of e5 and e4, and open the f-file for your rook. Look for attacks on f7.",
  'ruy-lopez':
    'Build slowly with c3, h3 and d4 once you are ready. Put rooks on e1 and d1, keep your bishop on the a2-g8 diagonal and aim for a king side attack or a good pawn break.',
  'danish-gambit':
    'You gave pawns for development: put your bishops on the long diagonals, bring the queen and a knight in, and attack the king side before Black untangles.',
  'evans-gambit':
    'Use your big center: castle, keep pawns on d4 and e4, and open lines with e5 or Ba3 ideas. Attack the black king before it gets safe.',
  'bishops-opening':
    'Choose a plan: d3, Nf3 and c3 for a calm game, or d4 for an open one. Castle, bring your knights out and keep your bishop aimed at f7.',
  ponziani:
    'Use your pawn center: finish development with d4 or d3, castle, and aim your pieces at the center. Do not forget to actually play d4.',
  'kings-gambit':
    'Open the f-file: castle, put a rook on f1 and attack the king side. If you win your pawn back, keep developing; if not, play for the attack.',
  'four-knights-game':
    "Keep it simple: castle, play d3 and Bg5, and regroup with Ne1 and f4 to open the f-file against Black's king.",
  'london-system':
    'Finish your set-up (Bf4, e3, Nf3, c3, Bd3, Nbd2, castle). Then play e4 to open the center, or attack the king side with Ne5 and Qf3.',
  'queens-gambit':
    'Develop with Bd3 or Be2 and castle, then aim for e4 or a queen-side minority attack. Use the c-file and your extra space.',
  'colle-system':
    "Castle and prepare e4. When you play it, your bishop on d3 and your knights aim at Black's king, so look for an attack on h7.",
  'english-opening':
    "Use the long diagonal and your extra space: Bg2, d3, Be3 and Rc1. Put pressure on Black's center and play on the queen side.",
  'caro-kann':
    'Finish development (...Ngf6, ...e6, ...Be7), castle and hit the center with ...c5. Trade your bad pieces and use your solid pawn structure.',
  scandinavian:
    "Castle, develop your bishop to f5 or g4, and keep the queen safe and active. Attack White's center with ...c5 or ...e5 when you are ready.",
  'french-defense':
    "Attack White's center with ...c5 and ...f6. Free your light-squared bishop (or trade it), castle and use your space on the queen side.",
  'sicilian-kan':
    'Castle, play ...b5 and ...Bb7 on the queen side and use the open c-file. Counterattack in the center with ...d5 or ...e5.',
  'petrov-defense':
    'Castle, develop ...Bf5 and ...Nbd7, and play ...c5 to pressure the center. Look for simple trades: you have an equal, healthy position.',
  'two-knights-defense-black':
    'Castle, play ...d6 and ...Be7, and trade the pieces that bother you. If you are a pawn up, keep it simple and only give material back for activity.',
  'ruy-lopez-black':
    "Challenge the center with ...c5 or ...d5, put rooks on e8 and c8, and keep your pieces coordinated. Wait for White's mistakes.",
  'kings-gambit-black':
    'Keep your extra pawn safe and develop. Castle, play ...d6 and ...Nc6, and look for tactics on the open f-file and the e1-h4 diagonal.',
  'pirc-defense':
    "Strike at the center with ...e5 or ...c5, use the long diagonal of your g7 bishop and castle. Attack White's overextended pawns.",
  'queens-gambit-declined-black':
    'Free your bishop with ...dxc4 and ...c5 or ...b6, castle and trade pieces. Aim for ...c5 and ...Nd5 to relieve the cramped position.',
  'slav-defense':
    'Castle, bring your pieces out and play ...e5 or ...c5 to challenge the center. Use your good bishop on g6 and play on the queen side.',
  'kings-indian-defense':
    'If the center is closed, attack on the king side with ...f5 and ...g5. If it opens, use your g7 bishop and strike with ...c5 or ...exd4.',
  'englund-gambit':
    'If White falls for the trap, collect the material. If not, keep developing: castle and use the b-file and your active queen.',
  'queens-gambit-accepted-black':
    'Finish development, castle and challenge the center with ...c5. Trade pieces and use your queen-side pawns. Do not try to keep the extra pawn.',
  'nimzo-indian-defense':
    "Trade your bishop for the knight when it helps, then attack White's doubled pawns on c3 and c4. Castle and play ...c5 or ...d5.",
  'london-defense-black':
    'Attack the base of the center with ...c5, ...Qb6 and ...Nc6. Trade the London bishop with ...Bd6 and aim for the ...e5 break.',
  'albin-countergambit':
    'Keep your d4 pawn alive, castle long and attack on the king side with ...Bg4 and ...f5. Avoid queen trades: your space is the trump.',
  'scholars-mate-defense':
    'Once the queen has moved, develop with tempo: attack her with knights and pawns, castle and take control of the center.',
  'fried-liver-defense':
    'Protect your king on e6 with ...Nac7, ...Qd7 and ...Bd7, then bring it to safety. Trade queens and use your extra piece.',
  'halloween-gambit-defense':
    'You are a piece up: develop with ...d6, ...Nge7 and ...Bb4, and castle. Trade pieces, avoid tricks and win the endgame.',
  'jerome-gambit-defense':
    'You are two pieces up: get the king safe, develop and trade queens. Watch out for checks on the e-file.',
  'stafford-gambit-defense':
    'You are a pawn up: develop, castle and trade queens when you can. Watch the f2 square for ...Bc5 and ...Qd4 tricks.',
  'englund-gambit-defense':
    'You are a pawn up: develop with Nf3, Bf4 or Nc3, castle and trade queens. Do not give the black queen free pawn grabs.',
};
