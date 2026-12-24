import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react';
import { Button } from './Button.js';
import { Grid, type GridProps } from './layout.js';
import type { Action } from './useAction.js';
import '#styles/cards';

export type CardMotion = 'none' | 'subtle' | 'playful' | 'lift';
export type CardSurface = 'solid' | 'glass';
type SurfaceProps = {
  className?: string;
  motion?: CardMotion;
  style?: CSSProperties;
  surface?: CardSurface;
};
export type CardProps = SurfaceProps &
  (
    | (ComponentProps<'div'> & { action?: never; href?: never })
    | (ComponentProps<'a'> & { action?: never; href: string })
    | (Omit<ComponentProps<'button'>, 'type'> & { action: Action; href?: never })
  );

export function Card({ className, motion = 'none', surface = 'solid', ...props }: CardProps) {
  const shared = {
    className: className ? 'nkzw-card ' + className : 'nkzw-card',
    'data-nkzw-motion': motion,
    'data-surface': surface,
  };
  if (props.href !== undefined) {
    return <a {...props} {...shared} />;
  }
  if (props.action) {
    return <Button {...props} {...shared} />;
  }
  return <div {...props} {...shared} />;
}

export function CardGrid({ className, ...props }: GridProps) {
  return (
    <Grid {...props} className={className ? 'nkzw-card-grid ' + className : 'nkzw-card-grid'} />
  );
}

export type ProjectCardProps = SurfaceProps & {
  accent?: string;
  children: ReactNode;
  href: string;
  icon?: ReactNode;
  renderLink?: (props: { children: ReactNode; href: string }) => ReactElement;
  title: ReactNode;
  titleAs?: 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
};

export function ProjectCard({
  children,
  icon,
  motion = 'lift',
  titleAs: Heading = 'h2',
  ...props
}: ProjectCardProps) {
  return (
    <Card
      className={props.className ? 'nkzw-project-card ' + props.className : 'nkzw-project-card'}
      motion={motion}
      style={props.style}
      surface={props.surface}
    >
      <div className="nkzw-card-row">
        {icon}
        <Heading className="nkzw-card-title" style={{ color: props.accent }}>
          {props.renderLink ? (
            props.renderLink({ children: props.title, href: props.href })
          ) : (
            <a href={props.href}>{props.title}</a>
          )}
        </Heading>
        <svg
          aria-hidden="true"
          fill="none"
          height="18"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          viewBox="0 0 18 18"
          width="18"
        >
          <path d="M4 14 14 4M4 4h10v10" />
        </svg>
      </div>
      <div className="nkzw-card-description">{children}</div>
    </Card>
  );
}
