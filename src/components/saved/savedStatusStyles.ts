import type { ZoneStatus } from '@/types/parking';

export function getSavedStatusStyles(status: ZoneStatus) {
  if (status === 'available') {
    return {
      badge: 'bg-available-container text-on-available-container',
      pin: 'bg-available text-on-available',
      dot: 'bg-available',
    };
  }
  if (status === 'occupied') {
    return {
      badge: 'bg-occupied-container text-on-occupied-container',
      pin: 'bg-occupied text-on-occupied',
      dot: 'bg-occupied',
    };
  }
  if (status === 'restricted' || status === 'temporarily_claimed') {
    return {
      badge: 'bg-restricted-container text-on-restricted-container',
      pin: 'bg-restricted text-on-restricted-container',
      dot: 'bg-restricted',
    };
  }
  return {
    badge: 'bg-unknown-container text-on-unknown-container',
    pin: 'bg-unknown text-on-unknown',
    dot: 'bg-unknown',
  };
}
