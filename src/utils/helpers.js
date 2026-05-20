import { Icons } from '../components/Icons';

export const channelIcon = (c) => ({ email: Icons.mail, chat: Icons.chat, phone: Icons.phone })[c];
export const channelLabel = (c) => ({ email: 'Email', chat: 'Live Chat', phone: 'Voicemail' })[c];

export const priorityMeta = (p) => ({
  high: {
    label: 'High',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: '#dc3545',
    ring: 'ring-rose-200'
  },
  medium: {
    label: 'Medium',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: '#d97706',
    ring: 'ring-amber-200'
  },
  low: {
    label: 'Low',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: '#16a34a',
    ring: 'ring-emerald-200'
  }
}[p]);
