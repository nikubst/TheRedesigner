import type { AppVariant } from '../config/appVariant';
import { enMessages } from './en';
import { faMessages, type AppMessages } from './fa';

export function getMessagesForVariant(variant: AppVariant): AppMessages {
  return variant === 'en' ? enMessages : faMessages;
}

export type { AppMessages };
