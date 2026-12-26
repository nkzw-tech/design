import { ArrowDownIcon } from '@phosphor-icons/react/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/ArrowUp';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { DownloadSimpleIcon } from '@phosphor-icons/react/DownloadSimple';
import { FolderIcon } from '@phosphor-icons/react/Folder';
import { FolderOpenIcon } from '@phosphor-icons/react/FolderOpen';
import { PencilSimpleIcon } from '@phosphor-icons/react/PencilSimple';
import { Fragment, useState, type ReactNode, type KeyboardEvent } from 'react';
import { FilterInput } from './FilterInput.js';
import {
  matchesFilter,
  type FilterOptions,
  type FilterToken,
  type SearchQuery,
} from './filters.js';
import { Checkbox } from './Forms.js';
import { ColumnWidth, GridColumns } from './GridColumns.js';
import { useMessages } from './locale.js';
import { reordered, useReorder } from './Reorder.js';
import { useSelection, type Action } from './useAction.js';

export type TreeItem = {
  children?: ReadonlyArray<TreeItem>;
  detail?: ReactNode;
  icon?: ReactNode;
  id: string;
  label: string;
};
export type TreeProps = {
  defaultExpanded?: ReadonlyArray<string>;
  items: ReadonlyArray<TreeItem>;
  label: string;
  onChange: (id: string) => void;
  selectBranches?: boolean;
  value: string;
};
export function Tree({
  defaultExpanded = [],
  items,
  label,
  onChange,
  selectBranches = true,
  value,
}: TreeProps) {
  const [focused, setFocused] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  function flatten(
    nodes: ReadonlyArray<TreeItem>,
    parent?: string,
    level = 1,
  ): Array<{ item: TreeItem; level: number; parent?: string; position: number; size: number }> {
    return nodes.flatMap((item, index) => [
      { item, level, parent, position: index + 1, size: nodes.length },
      ...(item.children && expanded.has(item.id) ? flatten(item.children, item.id, level + 1) : []),
    ]);
  }
  const visible = flatten(items);
  const entry = visible.some((row) => row.item.id === value) ? value : visible[0]?.item.id;
  const selected = selectBranches ? entry : value;
  return (
    <div aria-label={label} className="nkzw-tree" role="tree">
      {visible.map(
        (
          { item: { children, detail, icon, id, label: text }, level, parent, position, size },
          index,
        ) => {
          const branch = !!children?.length;
          const selectable = selectBranches || !branch;
          const open = branch && expanded.has(id);
          const Folder = open ? FolderOpenIcon : FolderIcon;
          function toggle() {
            if (!branch) {
              return;
            }
            const next = new Set(expanded);
            if (open) {
              next.delete(id);
            } else {
              next.add(id);
            }
            setExpanded(next);
          }
          return (
            <button
              aria-expanded={branch ? open : undefined}
              aria-level={level}
              aria-posinset={position}
              aria-selected={selectable ? selected === id : undefined}
              aria-setsize={size}
              key={id}
              onBlur={selectBranches ? undefined : () => setFocused(null)}
              onClick={(e) => {
                e.currentTarget.focus();
                if (!selectable) {
                  toggle();
                  return;
                }
                onChange(id);
                if (
                  branch &&
                  (!open || id === selected || (e.target as Element).closest('.nkzw-caret'))
                ) {
                  toggle();
                }
              }}
              onFocus={selectBranches ? undefined : () => setFocused(id)}
              onKeyDown={(e) => {
                let target = index;
                switch (e.key) {
                  case 'ArrowDown':
                    target++;
                    break;
                  case 'ArrowUp':
                    target--;
                    break;
                  case 'Home':
                    target = 0;
                    break;
                  case 'End':
                    target = visible.length - 1;
                    break;
                  case 'ArrowRight':
                    if (open) {
                      target++;
                    } else {
                      toggle();
                    }
                    break;
                  case 'ArrowLeft':
                    if (open) {
                      toggle();
                    } else {
                      target = visible.findIndex((row) => row.item.id === parent);
                    }
                    break;
                  default:
                    return;
                }
                e.preventDefault();
                if (target !== index && visible[target]) {
                  const next = visible[target].item;
                  if (selectBranches || !next.children?.length) {
                    onChange(next.id);
                  }
                  e.currentTarget.parentElement!.querySelectorAll('button')[target].focus();
                }
              }}
              role="treeitem"
              style={{ paddingInlineStart: 4 + 16 * (level - 1) }}
              tabIndex={(focused ?? entry) === id ? 0 : -1}
              type="button"
            >
              <span className="nkzw-caret">
                {branch && <CaretRightIcon aria-hidden size={12} weight="bold" />}
              </span>
              {icon ?? <Folder aria-hidden size={19} weight="duotone" />}
              <span>{text}</span>
              {detail != null && <small>{detail}</small>}
            </button>
          );
        },
      )}
    </div>
  );
}

export type TableColumn<T> = {
  align?: 'start' | 'end';
  key: string;
  label: string;
  render?: (item: T) => ReactNode;
  value: (item: T) => string | number;
};
export type SortableTableProps<T> = {
  columns: ReadonlyArray<TableColumn<T>>;
  defaultSort?: string;
  descending?: boolean;
  getId: (item: T) => string;
  items: ReadonlyArray<T>;
  label: string;
};
export type DataGridProps<T> = Omit<SortableTableProps<T>, 'columns'> & {
  columns: ReadonlyArray<TableColumn<T> & { filter?: FilterOptions }>;
  customizeColumns?: boolean;
  empty?: ReactNode;
  filterPlacement?: 'toolbar' | 'header';
  onRename?: (item: T, name: string) => void;
  onSelect?: (ids: Array<string>) => void;
  renderDetail?: (item: T) => ReactNode;
  search?: SearchQuery;
  selected?: ReadonlyArray<string>;
  summary?: (items: Array<T>, visible: ReadonlyArray<T>) => ReactNode;
} & (
    | { onReorder?: (items: Array<T>) => void; reorderAction?: never }
    | { onReorder?: never; reorderAction: Action<Array<T>> }
  );

export function SortableTable<T>(props: SortableTableProps<T>) {
  return <Rows {...props} grid={false} />;
}
export function DataGrid<T>(props: DataGridProps<T>) {
  return <Rows {...props} grid />;
}
function Rows<T>({
  columns: source,
  customizeColumns,
  defaultSort,
  descending = false,
  empty,
  filterPlacement = 'toolbar',
  getId,
  grid,
  items: input,
  label,
  onRename,
  onReorder,
  onSelect,
  renderDetail,
  reorderAction,
  search,
  selected = [],
  summary,
}: DataGridProps<T> & { grid: boolean }) {
  const m = useMessages();

  const [sort, setSort] = useState({ descending, key: defaultSort });
  const [editing, setEditing] = useState<string>();
  const [focus, setFocus] = useState<{ column: number; row?: string }>({ column: 0 });
  const [expanded, expand] = useState<string>();
  const [hidden, hide] = useState<Array<string>>([]);
  const [order, orderBy] = useState<Array<string>>([]);
  const [width, resize] = useState(208);
  const [filters, setFilters] = useState<Array<FilterToken>>([]);
  const setWidth = (next: number) => resize(Math.min(640, Math.max(120, Math.round(next))));
  const rank = (key: string) =>
    key === source[0]?.key ? -1 : order.includes(key) ? order.indexOf(key) : order.length;
  const ordered =
    customizeColumns && order.length
      ? source.toSorted((a, b) => rank(a.key) - rank(b.key))
      : source;
  const columns = customizeColumns
    ? ordered.filter((c, i) => !i || !hidden.includes(c.key))
    : source;
  const {
    pending,
    select: reorder,
    value: items,
  } = useSelection(input.slice(), reorderAction, onReorder);
  const query = search?.query.trim().toLowerCase();
  const filtered =
    filters.length || search
      ? items.filter(
          (item) =>
            (!query ||
              source.some((col) => String(col.value(item)).toLowerCase().includes(query))) &&
            source.every((col) => {
              const quick = col.filter && filters.find((f) => f.field === col.key);
              return (
                (!quick || matchesFilter(col.value(item), quick)) &&
                (!search ||
                  search.filters.every(
                    (f) => f.field !== col.key || matchesFilter(col.value(item), f),
                  ))
              );
            }),
        )
      : items;
  const column = columns.find((c) => c.key === sort.key);
  const rows = column
    ? filtered.toSorted((a, b) => {
        const x = column.value(a),
          y = column.value(b);
        return (
          (sort.descending ? -1 : 1) *
          (typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), undefined, { numeric: true }))
        );
      })
    : filtered;
  const Arrow = sort.descending ? ArrowDownIcon : ArrowUpIcon;
  const ids = new Set(selected);
  const selection = ids.size ? items.filter((item) => ids.has(getId(item))) : [];
  const movable = !!(onReorder || reorderAction) && !column;
  const moves = useReorder(rows, (from, to) => {
    const next = reordered(rows, from, to);
    if (rows === items) {
      reorder(next);
      return;
    }
    // Only swap visible slots, leaving hidden rows at their original positions.
    const positions = new Map(rows.map((item, i) => [getId(item), next[i]]));
    reorder(items.map((item) => positions.get(getId(item)) ?? item));
  });
  const visibleIds = onSelect ? rows.map(getId) : [];
  const selectedCount = visibleIds.filter((id) => ids.has(id)).length;
  const offset = Number(!!onSelect) + Number(movable);
  function filterControl(col: (typeof source)[number]) {
    return (
      col.filter && (
        <FilterInput
          field={{ ...col.filter, key: col.key, label: col.label }}
          iconOnly={filterPlacement === 'header'}
          key={col.key}
          onChange={(next) =>
            setFilters([...filters.filter((f) => f.field !== col.key), ...(next ? [next] : [])])
          }
          value={filters.find((f) => f.field === col.key) ?? null}
        />
      )
    );
  }
  const toolbar = filterPlacement === 'toolbar' && source.some((col) => col.filter);
  const manual = column && (onReorder || reorderAction);
  const tools = toolbar || customizeColumns || manual;
  // Filtering rows or hiding a column must leave the grid reachable by Tab.
  const active =
    focus.column < columns.length + offset &&
    (focus.row === undefined || rows.some((item) => getId(item) === focus.row))
      ? focus
      : { column: 0, row: undefined };
  const tab = (column: number, row?: string) =>
    grid ? (active.column === column && active.row === row ? 0 : -1) : undefined;
  function navigate(e: KeyboardEvent<HTMLTableElement>) {
    if (
      e.nativeEvent.isComposing ||
      (e.target as Element).matches('input[type=text], input:not([type])')
    ) {
      return;
    }
    const cell = (e.target as Element).closest('th,td') as HTMLTableCellElement | null;
    if (!cell || cell.closest('table') !== e.currentTarget) {
      return;
    }
    const navRows = Array.from(e.currentTarget.rows).filter(
      (row) => !row.hasAttribute('data-detail'),
    );
    let r = navRows.indexOf(cell.parentElement as HTMLTableRowElement);
    if (r < 0) {
      return;
    }
    let c = cell.cellIndex;
    switch (e.key) {
      case 'ArrowDown':
        r++;
        break;
      case 'ArrowUp':
        r--;
        break;
      case 'ArrowRight':
        c++;
        break;
      case 'ArrowLeft':
        c--;
        break;
      case 'Home':
        c = 0;
        if (e.ctrlKey) {
          r = 0;
        }
        break;
      case 'End':
        c = columns.length + offset - 1;
        if (e.ctrlKey) {
          r = rows.length;
        }
        break;
      case 'F2':
        if (r > 0 && onRename) {
          setEditing(getId(rows[r - 1]));
        }
        break;
      default:
        return;
    }
    e.preventDefault();
    navRows[r]?.cells[c]?.querySelector<HTMLElement>('[tabindex]')?.focus();
  }
  const refocus = (node: HTMLInputElement) => {
    const cell = node.parentElement;
    setEditing(undefined);
    requestAnimationFrame(() =>
      cell?.querySelector<HTMLButtonElement>('button:not(.nkzw-grid-expand)')?.focus(),
    );
  };
  const editable = (id: string, item: T, name: string) => {
    return editing === id ? (
      <input
        aria-label={m.rename}
        autoFocus
        className="nkzw-input"
        defaultValue={name}
        onBlur={() => setEditing(undefined)}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (!e.nativeEvent.isComposing && (e.key === 'Escape' || e.key === 'Enter')) {
            e.preventDefault();
            e.stopPropagation();
            const next = e.currentTarget.value.trim();
            if (e.key === 'Enter' && next && next !== name) {
              onRename?.(item, next);
            }
            refocus(e.currentTarget);
          }
        }}
      />
    ) : (
      <button
        className="nkzw-table-action"
        onClick={() => setEditing(id)}
        tabIndex={tab(offset, id)}
        type="button"
      >
        {columns[0].render?.(item) ?? name}
        <PencilSimpleIcon aria-hidden size={13} />
      </button>
    );
  };
  return (
    <>
      {tools && (
        <div className="nkzw-grid-tools nkzw-row">
          {toolbar && ordered.map(filterControl)}
          {manual && (
            <button
              className="nkzw-button"
              onClick={() => setSort({ descending: false, key: undefined })}
              type="button"
            >
              {m.manualOrder}
            </button>
          )}
          {customizeColumns && ordered.length > 0 && (
            <GridColumns
              columns={ordered}
              hidden={hidden}
              onChange={orderBy}
              onReset={() => {
                orderBy([]);
                hide([]);
                resize(208);
              }}
              onToggle={(key, show) => {
                hide(show ? hidden.filter((k) => k !== key) : [...hidden, key]);
                if (!show) {
                  setFilters(filters.filter((f) => f.field !== key));
                }
              }}
              setWidth={setWidth}
              width={width}
            />
          )}
        </div>
      )}
      {movable && moves.live}
      <div className="nkzw-table">
        <div>
          <table
            aria-busy={pending || undefined}
            aria-label={label}
            aria-multiselectable={onSelect ? true : undefined}
            onFocus={
              grid
                ? (e) => {
                    const cell = e.target.closest<HTMLTableCellElement>('th,td');
                    if (cell && cell.closest('table') === e.currentTarget) {
                      if (cell.parentElement?.hasAttribute('data-detail')) {
                        return;
                      }
                      const row = cell.parentElement?.dataset.row;
                      setFocus({
                        column: cell.cellIndex,
                        row,
                      });
                    }
                  }
                : undefined
            }
            onKeyDown={grid ? navigate : undefined}
            role={grid ? 'grid' : undefined}
          >
            <thead>
              <tr>
                {movable && (
                  <th aria-label={m.rowOrder}>
                    <span tabIndex={tab(0)} />
                  </th>
                )}
                {onSelect && (
                  <th>
                    <Checkbox
                      aria-label={m.selectAllRows}
                      checked={!!rows.length && selectedCount === rows.length}
                      label={null}
                      onChange={(all) =>
                        onSelect(
                          all
                            ? [...new Set([...selected, ...visibleIds])]
                            : selected.filter((id) => !visibleIds.includes(id)),
                        )
                      }
                      ref={(node) => {
                        if (node) {
                          node.indeterminate = selectedCount > 0 && selectedCount < rows.length;
                        }
                      }}
                      tabIndex={tab(Number(movable))}
                    />
                  </th>
                )}
                {columns.map((col, i) => (
                  <th
                    aria-sort={
                      sort.key === col.key
                        ? sort.descending
                          ? 'descending'
                          : 'ascending'
                        : undefined
                    }
                    data-align={col.align}
                    key={col.key}
                    scope="col"
                    style={
                      customizeColumns && i === 0
                        ? { maxWidth: width, minWidth: width, width }
                        : undefined
                    }
                  >
                    <div className="nkzw-grid-heading">
                      <button
                        className="nkzw-table-action"
                        onClick={() =>
                          setSort({
                            descending: sort.key === col.key && !sort.descending,
                            key:
                              (onReorder || reorderAction) &&
                              sort.key === col.key &&
                              sort.descending
                                ? undefined
                                : col.key,
                          })
                        }
                        tabIndex={tab(i + offset)}
                        type="button"
                      >
                        {col.label}
                        {sort.key === col.key && <Arrow aria-hidden size={14} />}
                      </button>
                      {filterPlacement === 'header' && filterControl(col)}
                    </div>
                    {customizeColumns && i === 0 && columns.length > 1 && (
                      <ColumnWidth
                        label={m.columnWidth(col.label)}
                        setWidth={setWidth}
                        width={width}
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody data-nkzw-reorder="">
              {rows.map((item, index) => {
                const id = getId(item);
                return (
                  <Fragment key={id}>
                    <tr
                      aria-selected={onSelect ? ids.has(id) : undefined}
                      data-move={movable ? moves.marker(index) : undefined}
                      data-nkzw-movable=""
                      data-row={id}
                    >
                      {movable && (
                        <td>
                          {moves.handle(
                            index,
                            String(columns[0]?.value(item) ?? id),
                            tab(0, id),
                            pending,
                          )}
                        </td>
                      )}
                      {onSelect && (
                        <td>
                          <Checkbox
                            aria-label={m.selectRow(String(columns[0].value(item)))}
                            checked={ids.has(id)}
                            label={null}
                            onChange={(checked) =>
                              onSelect(
                                checked ? [...selected, id] : selected.filter((v) => v !== id),
                              )
                            }
                            tabIndex={tab(Number(movable), id)}
                          />
                        </td>
                      )}
                      {columns.map((col, i) => (
                        <td
                          data-align={col.align}
                          key={col.key}
                          style={customizeColumns && i === 0 ? { maxWidth: width } : undefined}
                        >
                          <div className="nkzw-grid-cell">
                            {renderDetail && i === 0 && (
                              <button
                                aria-expanded={expanded === id}
                                aria-label={m.rowDetails(String(col.value(item)))}
                                className="nkzw-table-action nkzw-grid-expand"
                                onClick={() => expand(id === expanded ? undefined : id)}
                                type="button"
                              >
                                <CaretRightIcon aria-hidden size={16} weight="bold" />
                              </button>
                            )}
                            {onRename && i === 0 ? (
                              editable(id, item, String(col.value(item)))
                            ) : (
                              <span tabIndex={tab(i + offset, id)}>
                                {col.render?.(item) ?? col.value(item)}
                              </span>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                    {renderDetail && expanded === id && (
                      <tr data-detail="">
                        <td colSpan={columns.length + offset}>{renderDetail(item)}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {!rows.length && empty}
        {summary && (
          <div className="nkzw-grid-summary" role="status">
            {summary(selection, rows)}
          </div>
        )}
      </div>
    </>
  );
}

type Row = ReadonlyArray<string | number>;
function csv(rows: ReadonlyArray<Row>) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          if (typeof cell === 'number') {
            return cell;
          }
          const safe = /^\s*[=+@-]/.test(cell) ? "'" + cell : cell;
          return '"' + safe.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
}

export type DataTableProps = {
  columns: ReadonlyArray<string>;
  download?: string;
  label: string;
  rows: ReadonlyArray<ReadonlyArray<string | number>>;
};

export function DataTable({ columns, download, label, rows }: DataTableProps) {
  const m = useMessages();

  return (
    <div className="nkzw-table nkzw-data-table">
      <div>
        <table aria-label={label}>
          <thead>
            <tr>
              {columns.map((column, i) => (
                <th key={i} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {download && rows.length > 0 && (
        <a
          aria-label={m.downloadTable(label)}
          className="nkzw-link"
          download={download}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv([columns, ...rows]))}
        >
          <DownloadSimpleIcon aria-hidden size={16} />
          {m.downloadCSV}
        </a>
      )}
    </div>
  );
}
