import {
  Button,
  Dialog,
  Holo,
  SearchField,
  SegmentedControl,
  Progress,
  Pagination,
  EmptyState,
} from '@nkzw/design';
import { CardStack } from '@nkzw/design/card-stack';
import { ImageAtmosphere } from '@nkzw/design/image-atmosphere';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { HeartIcon } from '@phosphor-icons/react/Heart';
import { PlusIcon } from '@phosphor-icons/react/Plus';
import { useState, type PointerEvent } from 'react';
import './foil.css';
const images = import.meta.glob<string>('./assets/en-*.webp', { eager: true, import: 'default' });
function reflect(event: PointerEvent<HTMLSpanElement>) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const node = event.currentTarget;
  const { height, left, top, width } = node.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
  const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
  node.style.setProperty('--card-light-x', 100 * x + '%');
  node.style.setProperty('--card-light-y', 100 * y + '%');
  node.style.setProperty('--card-tilt-x', (0.5 - y) * 10 + 'deg');
  node.style.setProperty('--card-tilt-y', (x - 0.5) * 10 + 'deg');
}
function clearLight({ currentTarget }: PointerEvent<HTMLSpanElement>) {
  for (const key of ['--card-light-x', '--card-light-y', '--card-tilt-x', '--card-tilt-y']) {
    currentTarget.style.removeProperty(key);
  }
}
function Scan({ card }: { card: (typeof cards)[number] }) {
  return (
    <span
      className="card-scan"
      onPointerCancel={clearLight}
      onPointerDown={reflect}
      onPointerLeave={clearLight}
      onPointerMove={reflect}
    >
      <span className="card-face">
        <img alt="" draggable={false} src={card.src} />
        {card.id !== 58 && <span className="card-scan-shine" />}
      </span>
    </span>
  );
}
const cards = (
  [
    [4, 'Charizard'],
    [2, 'Blastoise'],
    [15, 'Venusaur'],
    [58, 'Pikachu'],
    [6, 'Gyarados'],
    [9, 'Magneton'],
    [1, 'Alakazam'],
    [16, 'Zapdos'],
    [10, 'Mewtwo'],
    [11, 'Nidoking'],
  ] as const
).map(([id, name]) => ({ id, name, src: images['./assets/en-base1-' + id + '.webp'] }));
type Print = (typeof cards)[number];
const perPage = 3;

export default function Folio({ density }: { density: string }) {
  const [query, search] = useState('');
  const [favorites, save] = useState([4, 15]);
  const [owned, collect] = useState([10, 16, 4, 15, 58]);
  const [active, select] = useState(4);
  const [arrangement, arrange] = useState<'fan' | 'deck'>('fan');
  const [filter, choose] = useState('all');
  const [page, go] = useState(1);
  const [card, open] = useState<Print | null>(null);
  const binder = owned.map((id) => cards.find((item) => item.id === id)!);
  const index = Math.max(0, owned.indexOf(active));
  const results = cards.filter(
    (c) =>
      c.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === 'all' ||
        (filter === 'missing' ? !owned.includes(c.id) : favorites.includes(c.id))),
  );
  const pages = Math.max(1, Math.ceil(results.length / perPage));
  const current = Math.min(page, pages);
  const offset = perPage * (current - 1);
  const liked = card && favorites.includes(card.id);

  function toggle(item: Print) {
    if (owned.includes(item.id)) {
      const next = owned.filter((id) => id !== item.id);
      collect(next);
      if (item.id === active) {
        select(next[Math.min(index, next.length - 1)] ?? 0);
      }
    } else {
      collect([...owned, item.id]);
      select(item.id);
    }
  }
  function binderButton(item: Print) {
    const included = owned.includes(item.id);
    return (
      <Button
        appearance={included ? 'tinted' : 'flat'}
        aria-label={
          included ? 'Remove ' + item.name + ' from binder' : 'Add ' + item.name + ' to binder'
        }
        aria-pressed={included}
        icon={included ? <CheckIcon weight="bold" /> : <PlusIcon />}
        motion="subtle"
        onClick={() => toggle(item)}
      >
        {included ? 'In binder' : 'Add to binder'}
      </Button>
    );
  }
  return (
    <div className="folio" data-density={density} data-nkzw="dark">
      <div className="appBar">
        <b>
          <Holo mode="always" variant="opal">
            Pocket Folio
          </Holo>
        </b>
        <div className="grow" />
        <SearchField
          icon
          label="Search cards"
          onChange={(v) => {
            search(v);
            go(1);
          }}
          placeholder="Search cards"
          value={query}
        />
      </div>
      <div className="folioBody">
        <ImageAtmosphere src={binder[index]?.src ?? ''} variant="light">
          <div className="binder">
            <div className="folioHeading">
              <strong>My binder</strong>
              <SegmentedControl
                label="Binder layout"
                onChange={arrange}
                options={[
                  { label: 'Fan', value: 'fan' },
                  { label: 'Deck', value: 'deck' },
                ]}
                value={arrangement}
              />
            </div>
            <div
              className="binderCards"
              data-full={(binder.length >= 4 && arrangement === 'fan') || undefined}
            >
              {binder.length ? (
                <CardStack
                  arrangement={arrangement}
                  aspectRatio={0.716}
                  getLabel={(item) => item.name}
                  items={binder}
                  label="Cards in binder"
                  onChange={(i) => select(binder[i].id)}
                  renderItem={(item) => <Scan card={item} />}
                  value={index}
                />
              ) : (
                <EmptyState title="Add a card to start your binder" />
              )}
            </div>
            <Progress label="Base Set" max={cards.length} value={binder.length} />
          </div>
        </ImageAtmosphere>
        <div className="catalogue">
          <SegmentedControl
            label="Collection"
            onChange={(v) => {
              choose(v);
              go(1);
            }}
            options={[
              { label: 'All cards', value: 'all' },
              { label: 'Missing', value: 'missing' },
              { label: 'Favorites', value: 'saved' },
            ]}
            value={filter}
          />
          <div className="shelf" key={offset}>
            {results.slice(offset, offset + perPage).map((item) => (
              <div className="folioItem" key={item.id}>
                <button
                  aria-label={item.name}
                  className="inspectCard"
                  onClick={() => open(item)}
                  type="button"
                >
                  <Scan card={item} />
                  <span>
                    {item.name}
                    {favorites.includes(item.id) && (
                      <HeartIcon aria-label="Favorite" weight="fill" />
                    )}
                  </span>
                </button>
                {binderButton(item)}
              </div>
            ))}
            {!results.length && (
              <EmptyState
                actions={
                  <Button
                    onClick={() => {
                      choose('all');
                      search('');
                      go(1);
                    }}
                  >
                    Show all cards
                  </Button>
                }
                title={
                  query
                    ? 'No matching cards'
                    : filter === 'missing'
                      ? 'Base Set complete'
                      : 'No favorites yet'
                }
              />
            )}
          </div>
          <Pagination label="Card pages" onChange={go} page={current} pages={pages} />
        </div>
      </div>
      <Dialog
        onOpenChange={(v) => {
          if (!v) {
            open(null);
          }
        }}
        open={!!card}
        size="small"
        title={card?.name || 'Card'}
      >
        {card && (
          <div className="cardDetail">
            <Scan card={card} />
            <div className="nkzw-row">
              {binderButton(card)}
              <Button
                aria-pressed={!!liked}
                className="favoriteCard"
                icon={<HeartIcon weight={liked ? 'fill' : 'regular'} />}
                onClick={() =>
                  save(liked ? favorites.filter((x) => x !== card.id) : [...favorites, card.id])
                }
              >
                {liked ? 'Remove from favorites' : 'Add to favorites'}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
