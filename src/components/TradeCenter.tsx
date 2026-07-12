import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { getSpace, isOwnable } from '../data/board';
import type { TradeOffer } from '../store/gameStore';

interface TradeCenterProps {
  playerId: string;
}

function OwnedPropertyPicker({
  playerId,
  selected,
  onToggle,
}: {
  playerId: string;
  selected: string[];
  onToggle: (spaceId: string) => void;
}) {
  const properties = useGameStore((s) => s.properties);
  const canIncludeInTrade = useGameStore((s) => s.canIncludeInTrade);
  const owned = Object.values(properties).filter((p) => p.ownerId === playerId);

  if (owned.length === 0) {
    return <p className="text-xs text-neutral-400">No properties.</p>;
  }

  return (
    <div className="flex flex-col gap-1">
      {owned.map((prop) => {
        const space = getSpace(prop.spaceId);
        if (!isOwnable(space)) return null;
        const tradeable = canIncludeInTrade(prop.spaceId);
        return (
          <label
            key={prop.spaceId}
            className={`flex items-center gap-2 text-sm ${tradeable ? '' : 'opacity-40'}`}
          >
            <input
              type="checkbox"
              disabled={!tradeable}
              checked={selected.includes(prop.spaceId)}
              onChange={() => onToggle(prop.spaceId)}
              className="h-4 w-4"
            />
            {space.name}
            {prop.mortgaged && <span className="text-red-600 text-xs"> (mortgaged)</span>}
            {!tradeable && <span className="text-xs text-neutral-400"> (sell buildings first)</span>}
          </label>
        );
      })}
    </div>
  );
}

function BankActions({ playerId }: { playerId: string }) {
  const properties = useGameStore((s) => s.properties);
  const canBuildHouse = useGameStore((s) => s.canBuildHouse);
  const canSellHouse = useGameStore((s) => s.canSellHouse);
  const canMortgage = useGameStore((s) => s.canMortgage);
  const buildHouse = useGameStore((s) => s.buildHouse);
  const sellHouse = useGameStore((s) => s.sellHouse);
  const mortgageProperty = useGameStore((s) => s.mortgageProperty);
  const unmortgageProperty = useGameStore((s) => s.unmortgageProperty);

  const owned = Object.values(properties).filter((p) => p.ownerId === playerId);
  if (owned.length === 0) return <p className="text-xs text-neutral-400">No properties.</p>;

  return (
    <div className="flex flex-col gap-2">
      {owned.map((prop) => {
        const space = getSpace(prop.spaceId);
        if (!isOwnable(space)) return null;
        return (
          <div
            key={prop.spaceId}
            className="flex items-center justify-between rounded border border-neutral-200 bg-white px-2 py-1.5 text-sm"
          >
            <span>
              {space.name}
              {prop.mortgaged && <span className="text-red-600"> (mortgaged)</span>}
              {space.type === 'property' && (prop.hasHotel || prop.houses > 0) && (
                <span className="text-neutral-500"> · {prop.hasHotel ? 'Hotel' : `${prop.houses}h`}</span>
              )}
            </span>
            <span className="flex flex-wrap justify-end gap-1.5">
              {space.type === 'property' && (
                <>
                  <button
                    type="button"
                    disabled={!canBuildHouse(prop.spaceId)}
                    onClick={() => buildHouse(prop.spaceId)}
                    className="rounded border border-emerald-300 px-2 py-0.5 text-xs text-emerald-700 disabled:opacity-30"
                  >
                    Build
                  </button>
                  <button
                    type="button"
                    disabled={!canSellHouse(prop.spaceId)}
                    onClick={() => sellHouse(prop.spaceId)}
                    className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                  >
                    Sell bldg
                  </button>
                </>
              )}
              {!prop.mortgaged ? (
                <button
                  type="button"
                  disabled={!canMortgage(prop.spaceId)}
                  onClick={() => mortgageProperty(prop.spaceId)}
                  className="rounded border border-neutral-300 px-2 py-0.5 text-xs disabled:opacity-30"
                >
                  Mortgage
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => unmortgageProperty(prop.spaceId)}
                  className="rounded border border-neutral-300 px-2 py-0.5 text-xs"
                >
                  Lift (${Math.round(space.mortgageValue * 1.1)})
                </button>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function TradeCenter({ playerId }: TradeCenterProps) {
  const players = useGameStore((s) => s.players);
  const executeTrade = useGameStore((s) => s.executeTrade);
  const self = players.find((p) => p.id === playerId)!;
  const others = players.filter((p) => p.id !== playerId && !p.bankrupt);

  const [tab, setTab] = useState<'trade' | 'bank'>('bank');
  const [counterpartyId, setCounterpartyId] = useState('');
  const [selfCash, setSelfCash] = useState('0');
  const [selfProps, setSelfProps] = useState<string[]>([]);
  const [otherCash, setOtherCash] = useState('0');
  const [otherProps, setOtherProps] = useState<string[]>([]);
  const [tradeMessage, setTradeMessage] = useState<string | null>(null);

  const counterparty = players.find((p) => p.id === counterpartyId);

  function toggleSelf(spaceId: string) {
    setSelfProps((prev) => (prev.includes(spaceId) ? prev.filter((id) => id !== spaceId) : [...prev, spaceId]));
  }
  function toggleOther(spaceId: string) {
    setOtherProps((prev) => (prev.includes(spaceId) ? prev.filter((id) => id !== spaceId) : [...prev, spaceId]));
  }

  function proposeTrade() {
    if (!counterparty) return;
    const offerFromA: TradeOffer = { cash: Number(selfCash) || 0, propertyIds: selfProps };
    const offerFromB: TradeOffer = { cash: Number(otherCash) || 0, propertyIds: otherProps };
    const result = executeTrade(playerId, counterparty.id, offerFromA, offerFromB);
    if (result.ok) {
      setTradeMessage('Trade completed.');
      setSelfCash('0');
      setSelfProps([]);
      setOtherCash('0');
      setOtherProps([]);
    } else {
      setTradeMessage(result.error ?? 'Trade failed.');
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('bank')}
          className={`flex-1 rounded py-1.5 text-sm font-medium ${
            tab === 'bank' ? 'bg-emerald-700 text-white' : 'bg-white border border-neutral-300'
          }`}
        >
          Mortgage / Sell to Bank
        </button>
        <button
          type="button"
          onClick={() => setTab('trade')}
          className={`flex-1 rounded py-1.5 text-sm font-medium ${
            tab === 'trade' ? 'bg-emerald-700 text-white' : 'bg-white border border-neutral-300'
          }`}
        >
          Trade with Player
        </button>
      </div>

      {tab === 'bank' && <BankActions playerId={playerId} />}

      {tab === 'trade' && (
        <div className="flex flex-col gap-3">
          <select
            value={counterpartyId}
            onChange={(e) => {
              setCounterpartyId(e.target.value);
              setTradeMessage(null);
            }}
            className="rounded border border-neutral-300 px-2 py-2 text-sm"
          >
            <option value="">Trade with…</option>
            {others.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {counterparty && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-2">
                  <p className="text-xs font-semibold">{self.name} gives</p>
                  <input
                    type="number"
                    min="0"
                    value={selfCash}
                    onChange={(e) => setSelfCash(e.target.value)}
                    className="rounded border border-neutral-300 px-2 py-1 text-sm"
                    placeholder="Cash"
                  />
                  <OwnedPropertyPicker playerId={playerId} selected={selfProps} onToggle={toggleSelf} />
                </div>
                <div className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-2">
                  <p className="text-xs font-semibold">{counterparty.name} gives</p>
                  <input
                    type="number"
                    min="0"
                    value={otherCash}
                    onChange={(e) => setOtherCash(e.target.value)}
                    className="rounded border border-neutral-300 px-2 py-1 text-sm"
                    placeholder="Cash"
                  />
                  <OwnedPropertyPicker playerId={counterparty.id} selected={otherProps} onToggle={toggleOther} />
                </div>
              </div>
              {tradeMessage && <p className="text-sm text-emerald-700">{tradeMessage}</p>}
              <button
                type="button"
                onClick={proposeTrade}
                className="rounded-lg bg-emerald-700 py-2.5 font-semibold text-white"
              >
                Execute Trade
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
