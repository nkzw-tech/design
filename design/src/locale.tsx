import { createContext, useContext, type ReactNode } from 'react';
import { english, type DesignMessages } from './messages.js';

export type { DesignMessages } from './messages.js';

const Locale = createContext({ locale: 'en-US', messages: english });

export type DesignProviderProps = {
  children: ReactNode;
  locale?: string;
  messages?: Partial<DesignMessages>;
};

export function DesignProvider({ children, locale, messages }: DesignProviderProps) {
  const parent = useLocale();
  // Preserve lazy translated getters. Resolve only labels actually used in this tree.
  const merged: DesignMessages = messages
    ? Object.create(parent.messages, Object.getOwnPropertyDescriptors(messages))
    : parent.messages;
  return (
    <Locale
      value={{
        locale: locale ?? parent.locale,
        messages: merged,
      }}
    >
      {children}
    </Locale>
  );
}
export function useLocale() {
  return useContext(Locale);
}
export function useMessages() {
  return useLocale().messages;
}
