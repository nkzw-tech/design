import { ArrowDownIcon } from '@phosphor-icons/react/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/ArrowUp';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { DownloadSimpleIcon } from '@phosphor-icons/react/DownloadSimple';
import { FolderIcon } from '@phosphor-icons/react/Folder';
import { FolderOpenIcon } from '@phosphor-icons/react/FolderOpen';
import { PencilSimpleIcon } from '@phosphor-icons/react/PencilSimple';
import { useState, type ReactNode, type KeyboardEvent } from 'react';
import { Checkbox } from './Forms.js';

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
  value: string;
};
export function Tree({ defaultExpanded = [], items, label, onChange, value }: TreeProps) {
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
  const selected = visible.some((row) => row.item.id === value) ? value : visible[0]?.item.id;
  return (
    <div aria-label={label} className="nkzw-tree" role="tree">
      {visible.map(
        (
          { item: { children, detail, icon, id, label: text }, level, parent, position, size },
          index,
        ) => {
          const branch = !!children?.length;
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
              aria-selected={selected === id}
              aria-setsize={size}
              key={id}
              onClick={(e) => {
                e.currentTarget.focus();
                onChange(id);
                if (
                  branch &&
                  (!open || id === selected || (e.target as Element).closest('.nkzw-caret'))
                ) {
                  toggle();
                }
              }}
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
                  onChange(visible[target].item.id);
                  e.currentTarget.parentElement!.querySelectorAll('button')[target].focus();
                }
              }}
              role="treeitem"
              style={{ paddingInlineStart: 4 + 16 * (level - 1) }}
              tabIndex={selected === id ? 0 : -1}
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
export type DataGridProps<T> = SortableTableProps<T> & {
  onRename?: (item: T, name: string) => void;
  onSelect?: (ids: Array<string>) => void;
  selected?: ReadonlyArray<string>;
  summary?: (items: Array<T>) => ReactNode;
};

export function SortableTable<T>(props: SortableTableProps<T>) {
  return <Rows {...props} grid={false} />;
}
export function DataGrid<T>(props: DataGridProps<T>) {
  return <Rows {...props} grid />;
}
function Rows<T>({
  columns,
  defaultSort,
  descending = false,
  getId,
  grid,
  items,
  label,
  onRename,
  onSelect,
  selected = [],
  summary,
}: DataGridProps<T> & { grid: boolean }) {
  const [sort, setSort] = useState({ descending, key: defaultSort });
  const [editing, setEditing] = useState<string>();
  const [focus, setFocus] = useState<{ column: number; row?: string }>({ column: 0 });
  const column = columns.find((c) => c.key === sort.key);
  const rows = column
    ? items.toSorted((a, b) => {
        const x = column.value(a),
          y = column.value(b);
        return (
          (sort.descending ? -1 : 1) *
          (typeof x === 'number' && typeof y === 'number'
            ? x - y
            : String(x).localeCompare(String(y), undefined, { numeric: true }))
        );
      })
    : items;
  const Arrow = sort.descending ? ArrowDownIcon : ArrowUpIcon;
  const ids = new Set(selected);
  const selection = items.filter((item) => ids.has(getId(item)));
  const offset = onSelect ? 1 : 0;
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
    let r = (cell.parentElement as HTMLTableRowElement).rowIndex,
      c = cell.cellIndex;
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
    e.currentTarget.rows[r]?.cells[c]?.querySelector<HTMLElement>('[tabindex]')?.focus();
  }
  const refocus = (node: HTMLInputElement) => {
    const cell = node.parentElement;
    setEditing(undefined);
    requestAnimationFrame(() => cell?.querySelector('button')?.focus());
  };
  const editable = (id: string, item: T, name: string) => {
    return editing === id ? (
      <input
        aria-label="Rename"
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
      <button onClick={() => setEditing(id)} tabIndex={tab(offset, id)} type="button">
        {columns[0].render?.(item) ?? name}
        <PencilSimpleIcon aria-hidden size={13} />
      </button>
    );
  };
  return (
    <div className="nkzw-table">
      <div>
        <table
          aria-label={label}
          aria-multiselectable={onSelect ? true : undefined}
          onFocus={
            grid
              ? (e) => {
                  const cell = e.target.closest<HTMLTableCellElement>('th,td');
                  if (cell && cell.closest('table') === e.currentTarget) {
                    const row = (cell.parentElement as HTMLTableRowElement).rowIndex;
                    setFocus({
                      column: cell.cellIndex,
                      row: row > 0 ? getId(rows[row - 1]) : undefined,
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
              {onSelect && (
                <th>
                  <Checkbox
                    aria-label="Select all rows"
                    checked={!!items.length && selection.length === items.length}
                    label={null}
                    onChange={(all) => onSelect(all ? items.map(getId) : [])}
                    ref={(node) => {
                      if (node) {
                        node.indeterminate =
                          selection.length > 0 && selection.length < items.length;
                      }
                    }}
                    tabIndex={tab(0)}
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
                >
                  <button
                    onClick={() =>
                      setSort({
                        descending: sort.key === col.key && !sort.descending,
                        key: col.key,
                      })
                    }
                    tabIndex={tab(i + offset)}
                    type="button"
                  >
                    {col.label}
                    {sort.key === col.key && <Arrow aria-hidden size={14} />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const id = getId(item);
              return (
                <tr aria-selected={onSelect ? ids.has(id) : undefined} key={id}>
                  {onSelect && (
                    <td>
                      <Checkbox
                        aria-label={'Select ' + columns[0].value(item)}
                        checked={ids.has(id)}
                        label={null}
                        onChange={(checked) =>
                          onSelect(checked ? [...selected, id] : selected.filter((v) => v !== id))
                        }
                        tabIndex={tab(0, id)}
                      />
                    </td>
                  )}
                  {columns.map((col, i) => (
                    <td data-align={col.align} key={col.key}>
                      {onRename && i === 0 ? (
                        editable(id, item, String(col.value(item)))
                      ) : (
                        <span tabIndex={tab(i + offset, id)}>
                          {col.render?.(item) ?? col.value(item)}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {summary && (
        <div className="nkzw-grid-summary" role="status">
          {summary(selection)}
        </div>
      )}
    </div>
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
          aria-label={'Download CSV for ' + label}
          className="nkzw-link"
          download={download}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv([columns, ...rows]))}
        >
          <DownloadSimpleIcon aria-hidden size={16} />
          Download CSV
        </a>
      )}
    </div>
  );
}
