import type { SlideTransition } from '@nkzw/remdx';

export const Themes = {
  default: {
    backgroundColor: 'var(--background-color)',
    color: 'var(--text-color)',
  },
};

export const slideTransition = {
  enter: {
    keyframes: {
      back: [
        {
          clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)',
          opacity: 0,
          transform: 'translate(-18px, 18px) scale(0.985)',
        },
        { offset: 0.42, opacity: 1 },
        {
          clipPath: 'polygon(0 0, 115% 0, 100% 100%, 0 100%)',
          opacity: 1,
          transform: 'translate(0, 0) scale(1)',
        },
      ],
      forward: [
        {
          clipPath: 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)',
          opacity: 0,
          transform: 'translate(18px, 18px) scale(0.985)',
        },
        { offset: 0.42, opacity: 1 },
        {
          clipPath: 'polygon(-15% 0, 100% 0, 100% 100%, 0 100%)',
          opacity: 1,
          transform: 'translate(0, 0) scale(1)',
        },
      ],
    },
    options: { duration: 500, easing: 'cubic-bezier(0.18, 0.8, 0.18, 1)' },
  },
  leave: {
    // ReMDX places the entering slide at z-index 2. Keep the blurred exit
    // above its opaque background so it stays visible in either direction.
    keyframes: [
      { filter: 'blur(0)', opacity: 1, transform: 'scale(1)', zIndex: '3' },
      {
        filter: 'blur(8px)',
        opacity: 0,
        transform: 'scale(0.975) translateY(-12px)',
        zIndex: '3',
      },
    ],
    options: { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.7, 1)' },
  },
} satisfies SlideTransition;
