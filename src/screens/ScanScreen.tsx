import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { BOARD, getSpace } from '../data/board';
import { CameraScanner } from '../components/QrScanner';
import { RaiseCashPanel } from '../components/RaiseCashPanel';
import { TradeCenter } from '../components/TradeCenter';
import { PrizeWheel } from '../components/PrizeWheel';
import { ReactionGame } from '../components/ReactionGame';
import { decodeScanCode } from '../lib/scanCodes';
import type { Card, CustomEventCard, WheelSegment } from '../types';

interface PendingDebt {
  creditor: string | 'bank';
  creditorLabel: string;
  targetCash: number;
  onSettled: () => void;
}

export function ScanScreen() {
  const started = useGameStore((s) => s.started);
  const players = useGameStore((s) => s.players);
  const settings = useGameStore((s) => s.settings);
  const currentTurnPlayerId = useGameStore((s) => s.currentTurnPlayerId);
  const bank = useGameStore((s) => s.bank);
  const wheelSegments = useGameStore((s) => s.wheelSegments);

  const passGo = useGameStore((s) => s.passGo);
  const landOnGo = useGameStore((s) => s.landOnGo);
  const advanceTurnAfter = useGameStore((s) => s.advanceTurnAfter);
  const buyProperty = useGameStore((s) => s.buyProperty);
  const awardAuctionWin = useGameStore((s) => s.awardAuctionWin);
  const payRent = useGameStore((s) => s.payRent);
  const chargePlayer = useGameStore((s) => s.chargePlayer);
  const addToFreeParkingPot = useGameStore((s) => s.addToFreeParkingPot);
  const awardFreeParkingPot = useGameStore((s) => s.awardFreeParkingPot);
  const awardWheelPrize = useGameStore((s) => s.awardWheelPrize);
  const goToJail = useGameStore((s) => s.goToJail);
  const getJailFee = useGameStore((s) => s.getJailFee);
  const releaseFromJail = useGameStore((s) => s.releaseFromJail);
  const useJailCard = useGameStore((s) => s.useJailCard);
  const leaveJailByDoubles = useGameStore((s) => s.leaveJailByDoubles);
  const failJailRoll = useGameStore((s) => s.failJailRoll);
  const drawChance = useGameStore((s) => s.drawChance);
  const drawCommunityChest = useGameStore((s) => s.drawCommunityChest);
  const drawCustomEvent = useGameStore((s) => s.drawCustomEvent);
  const declareBankruptcy = useGameStore((s) => s.declareBankruptcy);

  const [activePlayerId, setActivePlayerId] = useState<string | null>(null);
  const [useCamera, setUseCamera] = useState(true);
  const [showTradeCenter, setShowTradeCenter] = useState(false);
  const [scannedSpaceId, setScannedSpaceId] = useState<string | null>(null);
  const [diceRoll, setDiceRoll] = useState('');
  const [drawnCard, setDrawnCard] = useState<{ card: Card; deck: 'chance' | 'community-chest' } | null>(null);
  const [pendingDebt, setPendingDebt] = useState<PendingDebt | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [passedGoAwarded, setPassedGoAwarded] = useState(false);
  const [auctionForm, setAuctionForm] = useState<{ spaceId: string } | null>(null);
  const [auctionWinner, setAuctionWinner] = useState('');
  const [auctionBid, setAuctionBid] = useState('');
  const [freeParkingChoice, setFreeParkingChoice] = useState<'pot' | 'wheel' | null>(null);
  const [freeParkingWheelResult, setFreeParkingWheelResult] = useState<WheelSegment | null>(null);
  const [wheelSpunThisTurn, setWheelSpunThisTurn] = useState(false);
  const [showReactionGame, setShowReactionGame] = useState(false);
  const [drawnEvent, setDrawnEvent] = useState<CustomEventCard | null>(null);
  const [justSentToJail, setJustSentToJail] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [pendingSpecialRent, setPendingSpecialRent] = useState<'double-railroad' | 'ten-x-utility' | null>(null);

  const activePlayer = players.find((p) => p.id === activePlayerId) ?? null;
  const currentTurnPlayer = players.find((p) => p.id === currentTurnPlayerId) ?? null;
  const scannedSpace = scannedSpaceId ? getSpace(scannedSpaceId) : null;
  const properties = useGameStore((s) => s.properties);

  useEffect(() => {
    if (!activePlayer || !settings.turnTimerSeconds) {
      setSecondsLeft(null);
      return;
    }
    setSecondsLeft(settings.turnTimerSeconds);
    const interval = window.setInterval(() => {
      setSecondsLeft((t) => (t === null ? null : Math.max(0, t - 1)));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activePlayerId, settings.turnTimerSeconds]);

  function resetTurn() {
    setActivePlayerId(null);
    setScannedSpaceId(null);
    setDiceRoll('');
    setDrawnCard(null);
    setPendingDebt(null);
    setMessage(null);
    setPassedGoAwarded(false);
    setShowTradeCenter(false);
    setAuctionForm(null);
    setAuctionWinner('');
    setAuctionBid('');
    setFreeParkingChoice(null);
    setFreeParkingWheelResult(null);
    setWheelSpunThisTurn(false);
    setShowReactionGame(false);
    setDrawnEvent(null);
    setJustSentToJail(false);
    setPendingSpecialRent(null);
  }

  function goAgain() {
    setScannedSpaceId(null);
    setDiceRoll('');
    setDrawnCard(null);
    setMessage(null);
    setShowTradeCenter(false);
    setAuctionForm(null);
    setAuctionWinner('');
    setAuctionBid('');
    setFreeParkingChoice(null);
    setFreeParkingWheelResult(null);
    setDrawnEvent(null);
    setJustSentToJail(false);
    setPendingSpecialRent(null);
  }

  function endTurn() {
    if (activePlayer) advanceTurnAfter(activePlayer.id);
    resetTurn();
  }

  function handlePlayerScan(text: string) {
    const payload = decodeScanCode(text);
    if (!payload || payload.kind !== 'player') {
      setMessage('That looked like a board-space code, not a player card. Scan a player card first.');
      return;
    }
    const player = players.find((p) => p.id === payload.playerId);
    if (!player) {
      setMessage('Unrecognized player card.');
      return;
    }
    if (player.bankrupt) {
      setMessage(`${player.name} is already bankrupt and out of the game.`);
      return;
    }
    setActivePlayerId(player.id);
    setMessage(null);
  }

  function handleSpaceScan(text: string) {
    const payload = decodeScanCode(text);
    if (!payload || payload.kind !== 'space') {
      setMessage('That looked like a player card, not a board space. Scan the landed space.');
      return;
    }
    setScannedSpaceId(payload.spaceId);
    setMessage(null);
  }

  if (!started) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-neutral-600">Add at least 2 players and start the game in Setup before scanning.</p>
        <Link to="/setup" className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white">
          Go to Setup
        </Link>
      </div>
    );
  }

  // Step 1: pick the active player
  if (!activePlayer) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <h2 className="text-base font-semibold">Scan Player Card</h2>
        {currentTurnPlayer && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Up next: <span className="font-semibold">{currentTurnPlayer.name}</span>
          </p>
        )}
        {message && <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">{message}</p>}
        {useCamera ? (
          <CameraScanner active onDecode={handlePlayerScan} />
        ) : (
          <p className="text-sm text-neutral-500">Camera off — pick manually below.</p>
        )}
        <button type="button" onClick={() => setUseCamera((v) => !v)} className="text-sm text-emerald-700">
          {useCamera ? 'Having camera trouble? Pick manually' : 'Use camera instead'}
        </button>
        <div className="grid grid-cols-2 gap-2">
          {players
            .filter((p) => !p.bankrupt)
            .map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePlayerId(p.id)}
                className={`flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-left ${
                  p.id === currentTurnPlayerId
                    ? 'border-emerald-500 ring-1 ring-emerald-500'
                    : 'border-neutral-300'
                }`}
              >
                {p.photoUrl ? (
                  <img src={p.photoUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                )}
                <span className="text-base leading-none">{p.token}</span>
                <span className="flex-1">{p.name}</span>
                <span className="text-xs text-neutral-500">${p.cash}</span>
              </button>
            ))}
        </div>
      </div>
    );
  }

  // Debt settlement blocks everything else until resolved (including a forced jail-fee payment).
  if (pendingDebt) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <PlayerBanner player={activePlayer} />
        <RaiseCashPanel
          playerId={activePlayer.id}
          targetCash={pendingDebt.targetCash}
          creditorLabel={pendingDebt.creditorLabel}
          onSettled={() => {
            pendingDebt.onSettled();
            setPendingDebt(null);
          }}
          onBankrupt={() => {
            declareBankruptcy(activePlayer.id, pendingDebt.creditor);
            resetTurn();
          }}
        />
      </div>
    );
  }

  // Step 2: jail resolution takes priority, unless they were just sent to Jail this very turn
  // (in which case their turn simply ends — escaping is attempted on their next turn).
  if (activePlayer.inJail && !justSentToJail) {
    const fee = getJailFee(activePlayer.id);
    return (
      <div className="flex flex-col gap-3 py-2">
        <PlayerBanner player={activePlayer} />
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="mb-2 text-sm font-semibold text-amber-800">
            {activePlayer.name} is in Jail (attempt {activePlayer.jailTurns}/3). Jail fee: ${fee}.
          </p>
          {!showReactionGame ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  chargeOrRaise(fee, 'bank', 'the bank', 'jail fine', () =>
                    releaseFromJail(activePlayer.id, `paid $${fee} and left Jail.`),
                  )
                }
                className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
              >
                Pay ${fee} Fine & Leave Jail
              </button>
              <button
                type="button"
                onClick={() => setShowReactionGame(true)}
                className="rounded border border-emerald-300 bg-white px-3 py-2 text-sm font-medium text-emerald-800"
              >
                🎮 Play Reaction Game to Get Out Free
              </button>
              <button
                type="button"
                disabled={activePlayer.jailCards.chance < 1}
                onClick={() => useJailCard(activePlayer.id, 'chance')}
                className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-40"
              >
                Use Chance Get-Out-of-Jail Card
              </button>
              <button
                type="button"
                disabled={activePlayer.jailCards.communityChest < 1}
                onClick={() => useJailCard(activePlayer.id, 'community-chest')}
                className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-40"
              >
                Use Community Chest Get-Out-of-Jail Card
              </button>
              <button
                type="button"
                onClick={() => leaveJailByDoubles(activePlayer.id)}
                className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
              >
                Rolled Doubles — Leave Jail
              </button>
              <button
                type="button"
                onClick={() => {
                  failJailRoll(activePlayer.id);
                  const latest = useGameStore.getState().players.find((p) => p.id === activePlayer.id);
                  if (latest && latest.jailTurns >= 3) {
                    chargeOrRaise(fee, 'bank', 'the bank', 'forced jail release after 3 turns', () => {
                      releaseFromJail(activePlayer.id, `paid $${fee} and was released after 3 turns in Jail.`);
                      endTurn();
                    });
                  } else {
                    endTurn();
                  }
                }}
                className="rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
              >
                Didn't Roll Doubles — Stay in Jail (End Turn)
              </button>
            </div>
          ) : (
            <ReactionGame
              onResult={(won) => {
                setShowReactionGame(false);
                if (won) {
                  releaseFromJail(activePlayer.id, 'won the reaction challenge and left Jail for free!');
                } else {
                  chargeOrRaise(fee, 'bank', 'the bank', 'lost the jail mini-game', () =>
                    releaseFromJail(activePlayer.id, `lost the mini-game, paid $${fee}, and left Jail.`),
                  );
                }
              }}
            />
          )}
        </div>
        <button type="button" onClick={resetTurn} className="text-sm text-neutral-500">
          Cancel (wrong player scanned)
        </button>
      </div>
    );
  }

  // Step 3: scan the space they landed on
  if (!scannedSpace) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <PlayerBanner player={activePlayer} />
        {secondsLeft !== null && (
          <p
            className={`rounded-lg px-3 py-2 text-center text-sm font-semibold ${
              secondsLeft <= 10 ? 'bg-red-100 text-red-700' : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            ⏱ {secondsLeft}s left this turn
          </p>
        )}
        <PassGoButton
          awarded={passedGoAwarded}
          onAward={() => {
            passGo(activePlayer.id);
            setPassedGoAwarded(true);
          }}
        />
        <button
          type="button"
          onClick={() => setShowTradeCenter((v) => !v)}
          className="rounded-lg border border-neutral-300 bg-white py-2 text-sm font-medium"
        >
          {showTradeCenter ? 'Hide Trade / Manage Assets' : 'Trade / Mortgage / Sell — before rolling'}
        </button>
        {showTradeCenter && <TradeCenter playerId={activePlayer.id} />}

        {!showTradeCenter && (
          <div className="flex flex-col gap-1">
            {!drawnEvent ? (
              <button
                type="button"
                onClick={() => {
                  const card = drawCustomEvent(activePlayer.id);
                  setDrawnEvent(card);
                  checkPostCardDebt();
                }}
                className="rounded-lg border border-purple-300 bg-purple-50 py-2 text-sm font-medium text-purple-800"
              >
                🎲 Draw House Rules Card
              </button>
            ) : (
              <p className="rounded bg-purple-50 p-2 text-xs text-purple-800">{drawnEvent.label}</p>
            )}
          </div>
        )}

        {!showTradeCenter && (
          <>
            <h2 className="text-base font-semibold">Scan Landed Space</h2>
            {message && <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">{message}</p>}
            {useCamera ? (
              <CameraScanner active onDecode={handleSpaceScan} />
            ) : (
              <p className="text-sm text-neutral-500">Camera off — pick manually below.</p>
            )}
            <button type="button" onClick={() => setUseCamera((v) => !v)} className="text-sm text-emerald-700">
              {useCamera ? 'Having camera trouble? Pick manually' : 'Use camera instead'}
            </button>
            <select
              onChange={(e) => e.target.value && setScannedSpaceId(e.target.value)}
              defaultValue=""
              className="rounded border border-neutral-300 px-2 py-2 text-sm"
            >
              <option value="">Pick a space manually…</option>
              {BOARD.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </>
        )}
        <button type="button" onClick={resetTurn} className="text-sm text-neutral-500">
          Cancel / Switch Player
        </button>
      </div>
    );
  }

  // Step 4: resolve the space
  const prop = properties[scannedSpace.id];

  function chargeOrRaise(
    amount: number,
    creditor: string | 'bank',
    creditorLabel: string,
    reason: string,
    onSuccess?: () => void,
  ) {
    if (amount <= 0) {
      onSuccess?.();
      return;
    }
    const result = chargePlayer(activePlayer!.id, amount, creditor, reason);
    if (!result.ok) {
      setPendingDebt({
        creditor,
        creditorLabel,
        targetCash: amount,
        onSettled: () => {
          chargePlayer(activePlayer!.id, amount, creditor, reason);
          setMessage(`Payment of $${amount} settled.`);
          onSuccess?.();
        },
      });
    } else {
      setMessage(`Charged $${amount}.`);
      onSuccess?.();
    }
  }

  function checkPostCardDebt() {
    const latest = useGameStore.getState().players.find((p) => p.id === activePlayer!.id);
    if (latest && latest.cash < 0) {
      setPendingDebt({
        creditor: 'bank',
        creditorLabel: 'the bank',
        targetCash: 0,
        onSettled: () => {},
      });
    }
  }

  let body: React.ReactNode = null;

  if (scannedSpace.type === 'go') {
    const goAmount = settings.doubleGoLanding ? 400 : 200;
    body = (
      <ActionPanel title="GO">
        <button
          type="button"
          onClick={() => {
            landOnGo(activePlayer.id);
            setMessage(`Collected $${goAmount} for landing on GO.`);
          }}
          className="rounded-lg bg-emerald-700 py-3 font-semibold text-white"
        >
          Collect ${goAmount}
        </button>
      </ActionPanel>
    );
  } else if (scannedSpace.type === 'property' || scannedSpace.type === 'railroad' || scannedSpace.type === 'utility') {
    if (!prop.ownerId) {
      body = (
        <ActionPanel title={`${scannedSpace.name} — Unowned`}>
          <p className="text-sm text-neutral-600">Price: ${scannedSpace.price}</p>
          {!auctionForm ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={activePlayer.cash < scannedSpace.price}
                onClick={() => {
                  buyProperty(activePlayer.id, scannedSpace.id);
                  setMessage(`${activePlayer.name} bought ${scannedSpace.name}.`);
                }}
                className="flex-1 rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-40"
              >
                Buy for ${scannedSpace.price}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (settings.auctionUnboughtProperties) {
                    setAuctionForm({ spaceId: scannedSpace.id });
                  } else {
                    setMessage(`${activePlayer.name} declined to buy ${scannedSpace.name}.`);
                  }
                }}
                className="flex-1 rounded-lg border border-neutral-300 py-3 font-semibold"
              >
                Decline{settings.auctionUnboughtProperties ? ' → Auction' : ''}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-lg border border-neutral-300 bg-neutral-50 p-3">
              <p className="text-sm font-medium">Auction winner</p>
              <select
                value={auctionWinner}
                onChange={(e) => setAuctionWinner(e.target.value)}
                className="rounded border border-neutral-300 px-2 py-1 text-sm"
              >
                <option value="">Select winning bidder…</option>
                {players
                  .filter((p) => !p.bankrupt)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              <input
                type="number"
                min="0"
                value={auctionBid}
                onChange={(e) => setAuctionBid(e.target.value)}
                placeholder="Winning bid amount"
                className="rounded border border-neutral-300 px-2 py-1 text-sm"
              />
              <button
                type="button"
                disabled={!auctionWinner || !auctionBid}
                onClick={() => {
                  const price = Number(auctionBid);
                  const result = awardAuctionWin(auctionWinner, scannedSpace.id, price);
                  if (result.ok) {
                    setMessage('Auction settled.');
                    setAuctionForm(null);
                  } else {
                    setMessage('Winning bidder cannot afford that bid.');
                  }
                }}
                className="rounded bg-emerald-700 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Confirm Auction
              </button>
            </div>
          )}
        </ActionPanel>
      );
    } else if (prop.ownerId === activePlayer.id) {
      body = (
        <ActionPanel title={scannedSpace.name}>
          <p className="text-sm text-neutral-600">{activePlayer.name} already owns this property.</p>
        </ActionPanel>
      );
    } else {
      const owner = players.find((p) => p.id === prop.ownerId);
      const needsDice = scannedSpace.type === 'utility';
      const specialActive =
        (scannedSpace.type === 'railroad' && pendingSpecialRent === 'double-railroad') ||
        (scannedSpace.type === 'utility' && pendingSpecialRent === 'ten-x-utility');
      const rentPreview = payRent(activePlayer.id, scannedSpace.id, needsDice ? Number(diceRoll) || 0 : undefined, {
        doubleRailroadRent: pendingSpecialRent === 'double-railroad',
        tenXUtilityRent: pendingSpecialRent === 'ten-x-utility',
      });
      body = (
        <ActionPanel title={`${scannedSpace.name} — Owned by ${owner?.name ?? 'Unknown'}`}>
          {prop.mortgaged ? (
            <p className="text-sm text-neutral-600">This property is mortgaged — no rent due.</p>
          ) : (
            <>
              {specialActive && (
                <p className="text-xs font-medium text-purple-700">
                  Chance card bonus: {scannedSpace.type === 'railroad' ? 'double rent' : '10x dice roll'} applies.
                </p>
              )}
              {needsDice && (
                <input
                  type="number"
                  value={diceRoll}
                  onChange={(e) => setDiceRoll(e.target.value)}
                  placeholder="Dice roll total"
                  className="rounded border border-neutral-300 px-2 py-2 text-sm"
                />
              )}
              <p className="text-sm text-neutral-600">
                Rent due: <span className="font-semibold">${rentPreview.amount}</span>
              </p>
              <button
                type="button"
                disabled={needsDice && !diceRoll}
                onClick={() =>
                  chargeOrRaise(rentPreview.amount, owner!.id, owner!.name, `rent on ${scannedSpace.name}`, () =>
                    setPendingSpecialRent(null),
                  )
                }
                className="rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-40"
              >
                Charge ${rentPreview.amount} Rent
              </button>
            </>
          )}
        </ActionPanel>
      );
    }
  } else if (scannedSpace.type === 'tax') {
    body = (
      <ActionPanel title={scannedSpace.name}>
        <p className="text-sm text-neutral-600">Amount due: ${scannedSpace.amount}</p>
        <button
          type="button"
          onClick={() => {
            const amount = scannedSpace.amount;
            const result = chargePlayer(activePlayer.id, amount, 'bank', scannedSpace.name);
            if (result.ok) {
              if (settings.freeParkingPot) addToFreeParkingPot(amount);
              setMessage(`Paid $${amount} in ${scannedSpace.name}.`);
            } else {
              setPendingDebt({
                creditor: 'bank',
                creditorLabel: 'the bank',
                targetCash: amount,
                onSettled: () => {
                  chargePlayer(activePlayer.id, amount, 'bank', scannedSpace.name);
                  if (settings.freeParkingPot) addToFreeParkingPot(amount);
                },
              });
            }
          }}
          className="rounded-lg bg-emerald-700 py-3 font-semibold text-white"
        >
          Pay ${scannedSpace.amount}
        </button>
      </ActionPanel>
    );
  } else if (scannedSpace.type === 'chance' || scannedSpace.type === 'community-chest') {
    const deck = scannedSpace.type === 'chance' ? 'chance' : 'community-chest';
    body = (
      <ActionPanel title={scannedSpace.name}>
        {!drawnCard ? (
          <button
            type="button"
            onClick={() => {
              const card =
                deck === 'chance' ? drawChance(activePlayer.id) : drawCommunityChest(activePlayer.id);
              setDrawnCard({ card, deck });
              if (card.effects.some((e) => e.kind === 'go-to-jail')) setJustSentToJail(true);
              if (card.effects.some((e) => e.kind === 'advance-to-nearest-railroad')) {
                setPendingSpecialRent('double-railroad');
              }
              if (card.effects.some((e) => e.kind === 'advance-to-nearest-utility')) {
                setPendingSpecialRent('ten-x-utility');
              }
              checkPostCardDebt();
            }}
            className="rounded-lg bg-emerald-700 py-3 font-semibold text-white"
          >
            Draw Card
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm">{drawnCard.card.text}</p>
            {drawnCard.card.effects.some((e) => e.kind === 'advance-to-space' && e.grantGoIfPassed) && (
              <button
                type="button"
                onClick={() => {
                  passGo(activePlayer.id);
                  setMessage('Awarded $200 for passing GO.');
                }}
                className="rounded border border-emerald-300 py-2 text-sm font-medium text-emerald-700"
              >
                Token Passed GO — Award $200
              </button>
            )}
            {(drawnCard.card.effects.some((e) => e.kind === 'advance-to-nearest-railroad') ||
              drawnCard.card.effects.some((e) => e.kind === 'advance-to-nearest-utility')) && (
              <p className="text-xs text-neutral-500">
                Move the token to the nearest matching space, then scan that space to charge rent if it's owned.
              </p>
            )}
          </div>
        )}
      </ActionPanel>
    );
  } else if (scannedSpace.type === 'jail') {
    body = (
      <ActionPanel title="Just Visiting">
        <p className="text-sm text-neutral-600">No action needed — just visiting Jail.</p>
        {settings.justVisitingRollAgain && (
          <button
            type="button"
            onClick={goAgain}
            className="rounded-lg border border-emerald-300 bg-emerald-50 py-2.5 font-medium text-emerald-800"
          >
            Roll Again (Just Visiting bonus)
          </button>
        )}
      </ActionPanel>
    );
  } else if (scannedSpace.type === 'free-parking') {
    const canSpin = !wheelSpunThisTurn;
    body = (
      <ActionPanel title="Free Parking">
        {freeParkingChoice === null && (
          <div className="flex flex-col gap-2">
            {settings.freeParkingPot && (
              <button
                type="button"
                disabled={bank.freeParkingPot === 0}
                onClick={() => {
                  awardFreeParkingPot(activePlayer.id);
                  setFreeParkingChoice('pot');
                }}
                className="rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-40"
              >
                Collect Pot (${bank.freeParkingPot})
              </button>
            )}
            <button
              type="button"
              disabled={!canSpin}
              onClick={() => setFreeParkingChoice('wheel')}
              className="rounded-lg border border-neutral-300 py-3 font-semibold disabled:opacity-40"
            >
              {canSpin ? 'Spin the Prize Wheel' : 'Already spun the wheel this turn'}
            </button>
            {!settings.freeParkingPot && !canSpin && (
              <p className="text-sm text-neutral-600">Nothing else happens here.</p>
            )}
          </div>
        )}
        {freeParkingChoice === 'pot' && <p className="text-sm text-emerald-700">Pot collected.</p>}
        {freeParkingChoice === 'wheel' && (
          <div className="flex flex-col items-center gap-2">
            <PrizeWheel
              segments={wheelSegments}
              disabled={wheelSpunThisTurn}
              onResult={(segment) => {
                awardWheelPrize(activePlayer.id, segment);
                setWheelSpunThisTurn(true);
                setFreeParkingWheelResult(segment);
              }}
            />
            {freeParkingWheelResult && (
              <p className="text-sm font-medium">
                Result: {freeParkingWheelResult.label}
                {freeParkingWheelResult.amount > 0 && ` (+$${freeParkingWheelResult.amount})`}
              </p>
            )}
          </div>
        )}
      </ActionPanel>
    );
  } else if (scannedSpace.type === 'go-to-jail') {
    body = (
      <ActionPanel title="Go To Jail">
        <button
          type="button"
          onClick={() => {
            goToJail(activePlayer.id);
            setJustSentToJail(true);
            setMessage(`${activePlayer.name} was sent to Jail.`);
          }}
          className="rounded-lg bg-red-700 py-3 font-semibold text-white"
        >
          Send to Jail
        </button>
      </ActionPanel>
    );
  }

  return (
    <div className="flex flex-col gap-3 py-2">
      <PlayerBanner player={activePlayer} />
      <PassGoButton
        awarded={passedGoAwarded}
        onAward={() => {
          passGo(activePlayer.id);
          setPassedGoAwarded(true);
        }}
      />
      {message && <p className="rounded bg-emerald-50 p-2 text-sm text-emerald-800">{message}</p>}
      {body}
      {scannedSpace.type !== 'go-to-jail' && !justSentToJail && (
        <button
          type="button"
          onClick={goAgain}
          className="rounded-lg border border-amber-300 bg-amber-50 py-2.5 font-medium text-amber-800"
        >
          {settings.doublesChooseAnySpace ? 'Rolled Doubles — Move to Any Space' : 'Rolled Doubles — Roll Again'}
        </button>
      )}
      <button
        type="button"
        onClick={endTurn}
        className="rounded-lg border border-neutral-300 py-3 font-medium text-neutral-700"
      >
        Done — Next Player
      </button>
    </div>
  );
}

function PlayerBanner({
  player,
}: {
  player: { name: string; color: string; cash: number; token: string; photoUrl: string | null; team: string | null };
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-sm">
      {player.photoUrl ? (
        <img src={player.photoUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
      ) : (
        <span className="h-4 w-4 rounded-full" style={{ background: player.color }} />
      )}
      <span className="text-xl leading-none">{player.token}</span>
      <span className="flex-1 font-semibold">
        {player.name}
        {player.team && <span className="ml-1 text-xs font-normal text-neutral-400">({player.team})</span>}
      </span>
      <span className="text-lg font-bold">${player.cash}</span>
    </div>
  );
}

function PassGoButton({ awarded, onAward }: { awarded: boolean; onAward: () => void }) {
  return (
    <button
      type="button"
      disabled={awarded}
      onClick={onAward}
      className="rounded-lg border border-emerald-300 bg-emerald-50 py-2 text-sm font-medium text-emerald-800 disabled:opacity-40"
    >
      {awarded ? 'Passed GO — $200 awarded' : 'Passed GO this move? Award $200'}
    </button>
  );
}

function ActionPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white p-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </div>
  );
}
