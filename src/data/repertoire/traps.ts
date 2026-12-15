import type { TrapSource } from '../types';

// Every trap line is replayed through chess.js at build time, and checked with the engine in
// scripts/sanity-engine-report.ts (the trap must swing the evaluation sharply to the springer).

export const TRAPS: TrapSource[] = [
  {
    id: 'legal-mate',
    name: "Legal's Mate",
    springer: 'white',
    openingId: 'italian-giuoco-piano',
    moves: '1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#',
    explanation:
      "Black pins your knight with ...Bg4 and thinks the queen is safe. You ignore the pin: Nxe5! offers your queen. If Black takes it, Bxf7+ and Nd5 is checkmate with just minor pieces. Watch for it whenever Black pins your f3 knight and the f7 square is weak.",
    baitPly: 8,
  },
  {
    id: 'blackburne-shilling',
    name: 'Blackburne Shilling Gambit',
    springer: 'black',
    openingId: 'two-knights-defense-black',
    moves: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#',
    explanation:
      "Black offers the e5 pawn with ...Nd4. If White grabs it and then greedily takes f7, Black's queen takes g2 and e4 with check, and ...Nf3 is checkmate. White's safe replies are 4.Nxd4 or 5.Bxf7+. Play it only against opponents who like to grab pawns.",
    baitPly: 5,
  },
  {
    id: 'fishing-pole',
    name: 'Fishing Pole Trap',
    springer: 'black',
    openingId: 'ruy-lopez-black',
    moves: '1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Ng4 5. h3 h5 6. hxg4 hxg4 7. Ne1 Qh4 8. d4 Qh1#',
    explanation:
      'Black plays ...Ng4 and ...h5 as bait. If White takes the knight with hxg4, the h-file opens and the black queen arrives on h4 with a deadly attack on the king. White should answer 5...h5 with a calm move, not by taking the knight.',
    baitPly: 7,
  },
  {
    id: 'lasker-trap',
    name: 'Lasker Trap (Albin Countergambit)',
    springer: 'black',
    openingId: 'albin-countergambit',
    moves: '1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3 6. Bxb4 exf2+ 7. Ke2 fxg1=N+',
    explanation:
      "After 4.e3? Black checks with ...Bb4+, then takes on e3. If White grabs the bishop with Bxb4, ...exf2+ and the pawn promotes on g1 to a knight with check, winning the queen. Promoting to a knight, not a queen, is the key idea. White should play 4.Nf3.",
    baitPly: 7,
  },
  {
    id: 'elephant-trap',
    name: 'Elephant Trap',
    springer: 'black',
    openingId: 'queens-gambit-declined-black',
    moves: '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5 Nxd5 7. Bxd8 Bb4+ 8. Qd2 Bxd2+ 9. Kxd2 Kxd8',
    explanation:
      "White thinks the d5 pawn is free and the queen is trapped. But after Nxd5 Nxd5 Bxd8, the check ...Bb4+ wins back the queen and Black comes out a piece ahead. If your opponent grabs d5, remember: take the knight, then check.",
    baitPly: 5,
  },
  {
    id: 'noahs-ark-trap',
    name: "Noah's Ark Trap",
    springer: 'black',
    openingId: 'ruy-lopez-black',
    moves:
      '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 d6 5. d4 b5 6. Bb3 Nxd4 7. Nxd4 exd4 8. Qxd4 c5 9. Qd5 Be6 10. Qc6+ Bd7 11. Qd5 c4',
    explanation:
      "White grabs the d4 pawn with the queen. Black attacks the queen with ...c5 and then plays ...c4, trapping the bishop on b3 behind the pawns. The bishop cannot escape, so White loses a piece. White should not take on d4 with the queen.",
    baitPly: 14,
  },
  {
    id: 'englund-trap',
    name: 'Englund Gambit Trap',
    springer: 'black',
    openingId: 'englund-gambit',
    moves:
      '1. d4 e5 2. dxe5 Nc6 3. Nf3 Qe7 4. Bf4 Qb4+ 5. Bd2 Qxb2 6. Bc3 Bb4 7. Qd2 Bxc3 8. Nxc3 Qxa1+',
    explanation:
      "After 5...Qxb2 White tries to trap the queen with Bc3 and Black replies ...Bb4!, pinning the bishop to the king. White cannot take the queen and Black wins the rook on a1. White must play 6.Nc3 or a safer move instead of 6.Bc3.",
    baitPly: 10,
  },
  {
    id: 'scholars-mate',
    name: "Scholar's Mate",
    springer: 'white',
    openingId: 'scholars-mate-defense',
    moves: '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#',
    explanation:
      "White brings the queen and bishop to attack f7, which only the king defends. If Black develops with ...Nf6?? the queen takes on f7 with checkmate. Black defends with ...g6 or ...Qe7, or hits the queen with ...Nf6 only when f7 is covered.",
    baitPly: 5,
  },
  {
    id: 'petrov-trap',
    name: 'Petrov Trap (the e4 pawn)',
    springer: 'white',
    openingId: 'petrov-defense',
    moves: '1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nxe4 4. Qe2 Nf6 5. Nc6+ Qe7 6. Nxe7',
    explanation:
      'If Black takes on e4 before kicking the e5 knight away, Qe2 pins the knight to the king. If Black retreats with ...Nf6?? then Nc6+ is a discovered check and the queen is lost. The safe move is 3...d6 first. After 4.Qe2 the only good reply is 4...Qe7.',
    baitPly: 5,
  },
];
