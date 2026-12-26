import type { ComponentProps } from 'react';
import { accents } from './accents.js';
import { useMessages } from './locale.js';
import type { FieldVariant } from './props.js';
import { shapes } from './shapes.js';
import '#styles/typeahead';
import '#styles/style';
import '#styles/dialog';
import '#styles/note';
import '#styles/notification';
import '#styles/slider';
import '#styles/shimmer';
import '#styles/holo';
import '#styles/components';
import {
  Avatar as BaseAvatar,
  type AvatarProps as BaseAvatarProps,
  SegmentedControl as BaseSegments,
  type SegmentedControlProps as BaseSegmentedProps,
  TextField as BaseField,
  type TextFieldProps as BaseFieldProps,
  TagInput as BaseTags,
  type TagInputProps as BaseTagInputProps,
} from './unstyled.js';

export { accents, shapes };
export { AdaptiveSelect, type AdaptiveSelectProps } from './AdaptiveSelect.js';
export { FilterInput, type FilterInputProps } from './FilterInput.js';
export { Search, type SearchProps } from './Search.js';
export type { FilterOptions, FilterField, FilterToken, SearchQuery } from './filters.js';
export type { ActionTone, ControlSize, FeedbackTone, FieldVariant } from './props.js';
export type Shape = (typeof shapes)[number];
export type Accent = (typeof accents)[number];
export { Shimmer, shimmerVariants, type ShimmerProps, type ShimmerVariant } from './Shimmer.js';
export { Holo, holoVariants, type HoloProps, type HoloVariant } from './Holo.js';
export { Note, type NoteProps } from './Note.js';
export { Notification, type NotificationProps } from './Notification.js';
export { CopyButton, type CopyButtonProps } from './CopyButton.js';
export { NumberInput, type NumberInputProps } from './react.js';
export { Button, type ButtonProps, StableLabel } from './react.js';
export { Badge, type BadgeProps } from './Badge.js';
export { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead/core';
export { Typeahead, type TypeaheadProps } from './Typeahead.js';
export { type Action, matchesQuery, useAction, useCopiedState } from './unstyled.js';

function classes(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

export type BoxProps =
  | (ComponentProps<'div'> & { as?: 'div' })
  | (ComponentProps<'section'> & { as: 'section' | 'aside' | 'article' });

export function Box({ className, ...props }: BoxProps) {
  const styleClass = classes('nkzw-panel', className);
  if (props.as && props.as !== 'div') {
    const { as: Element, ...rest } = props;
    return <Element {...rest} className={styleClass} />;
  }
  const { as: Element = 'div', ...rest } = props;
  return <Element {...rest} className={styleClass} />;
}

export type AvatarProps = BaseAvatarProps & { variant?: 'squircle' | 'circle' | 'color' };
export function Avatar({ className, variant = 'squircle', ...props }: AvatarProps) {
  const shape =
    variant === 'squircle'
      ? 'nkzw-avatar'
      : variant === 'circle'
        ? 'nkzw-avatar nkzw-round'
        : 'nkzw-avatar nkzw-round nkzw-avatar-color';
  return <BaseAvatar className={classes(shape, className)} {...props} />;
}
export type TagInputProps<T> = BaseTagInputProps<T> & {
  variant?: 'soft' | 'outline' | 'color';
};

export function TagInput<T>({ className, variant = 'soft', ...props }: TagInputProps<T>) {
  return (
    <BaseTags
      className={classes('nkzw-input nkzw-tags nkzw-tags-' + variant, className)}
      removeLabel={useMessages().remove}
      {...props}
    />
  );
}
export type TextFieldProps = BaseFieldProps & { variant?: FieldVariant };
export function TextField({ className, variant = 'outline', ...props }: TextFieldProps) {
  return (
    <BaseField
      className={classes('nkzw-input nkzw-field nkzw-field-' + variant, className)}
      {...props}
    />
  );
}
export type SegmentedControlProps<T extends string> = BaseSegmentedProps<T> & {
  variant?: 'inset' | 'bordered' | 'accent';
  wide?: boolean;
};
export function SegmentedControl<T extends string>({
  className,
  itemClassName,
  variant = 'inset',
  wide = false,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <BaseSegments
      className={classes(
        'nkzw-segments nkzw-segments-' + variant + (wide ? ' nkzw-segments-wide' : ''),
        className,
      )}
      itemClassName={classes('nkzw-button', itemClassName)}
      {...props}
    />
  );
}

export { DropdownMenu, type DropdownMenuProps, Tooltip, type TooltipProps } from './Overlay.js';
export { Select, type SelectProps } from './Select.js';

export {
  Card,
  CardGrid,
  type CardMotion,
  type CardProps,
  type CardSurface,
  ProjectCard,
  type ProjectCardProps,
} from './cards.js';
export { type Gap, gaps, Grid, type GridProps, Page, type PageProps, spacing } from './layout.js';
export {
  Checkbox,
  type CheckboxProps,
  Field,
  type FieldProps,
  Fieldset,
  type FieldsetProps,
  Switch,
  type SwitchProps,
  Textarea,
  type TextareaProps,
} from './Forms.js';
export { Settings, type SettingsProps } from './Settings.js';
export { Dialog, type DialogProps } from './Dialog.js';
export { type Command, CommandPalette, type CommandPaletteProps } from './CommandPalette.js';

export {
  DataGrid,
  type DataGridProps,
  DataTable,
  type DataTableProps,
  SortableTable,
  type SortableTableProps,
  type TableColumn,
  Tree,
  type TreeItem,
  type TreeProps,
} from './Collections.js';
export {
  EmptyState,
  type EmptyStateProps,
  Image,
  type ImageProps,
  Notice,
  type NoticeProps,
  Progress,
  type ProgressProps,
  ValidationSummary,
  type ValidationSummaryProps,
} from './Feedback.js';
export {
  DatePicker,
  type DatePickerProps,
  FileUpload,
  type FileUploadProps,
  MultiSelect,
  type MultiSelectProps,
  RadioGroup,
  type RadioGroupProps,
  SearchField,
  type SearchFieldProps,
} from './Inputs.js';

export { Slider, type SliderProps } from './SliderField.js';
export {
  KeyboardShortcuts,
  type KeyboardShortcutsProps,
  Popover,
  type PopoverProps,
  SideSheet,
  type SideSheetProps,
  SplitButton,
  type SplitButtonProps,
  Toolbar,
  type ToolbarProps,
} from './Panels.js';
export {
  Breadcrumbs,
  type BreadcrumbsProps,
  Disclosure,
  type DisclosureProps,
  PageHeader,
  type PageHeaderProps,
  Pagination,
  type PaginationProps,
  TabList,
  type TabListProps,
  Tabs,
  type TabsProps,
} from './Navigation.js';
