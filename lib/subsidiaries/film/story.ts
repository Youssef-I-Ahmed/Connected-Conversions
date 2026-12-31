import { motion } from '../../motion-config';

/** The film as it was chosen: the order in which the deal is told, and the thing that stands for each company. To change who has what, change kind:
    any company can have any of the eight, as long as each is used once. */
export type Kind = 'cards' | 'book' | 'trophy' | 'screen' | 'model' | 'cradle' | 'case' | 'contract';
export const STORY = [
  { id: 'identity', kind: 'cards' },
  { id: 'knowledge', kind: 'book' },
  { id: 'potential', kind: 'trophy' },
  { id: 'systems', kind: 'screen' },
  { id: 'ventures', kind: 'model' },
  { id: 'flow', kind: 'cradle' },
  { id: 'capital', kind: 'case' },
  { id: 'conversions', kind: 'contract' },
] as const satisfies readonly { id: string; kind: Kind }[];

/** size: how close the camera is. shadow: how dark the lamp's shadow is. blur: how soft what is out of focus is. pace: how fast the camera travels. follow: how much it follows the mouse. */
export const LOOK = { size: 0.7, shadow: 0.4, blur: 0.5, pace: 1.05 * motion.scrollPace, follow: 2.5 };
