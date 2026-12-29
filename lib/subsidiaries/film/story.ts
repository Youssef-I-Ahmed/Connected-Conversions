/** The film as it was chosen: the order in which the deal is told, and the thing that stands for each company. To change who has what, change kind:
    any company can have any of the eight, as long as each is used once. beat: the line over the company's name. */
export type Kind = 'cards' | 'book' | 'trophy' | 'screen' | 'model' | 'cradle' | 'case' | 'contract';
export const STORY = [
  { id: 'identity', kind: 'cards', beat: { en: 'The introduction', ar: 'التعارف' } },
  { id: 'knowledge', kind: 'book', beat: { en: 'The homework', ar: 'التحضير' } },
  { id: 'potential', kind: 'trophy', beat: { en: 'The ambition', ar: 'الطموح' } },
  { id: 'systems', kind: 'screen', beat: { en: 'The system', ar: 'السيستم شغال' } },
  { id: 'ventures', kind: 'model', beat: { en: 'The plan', ar: 'المخطط' } },
  { id: 'flow', kind: 'cradle', beat: { en: 'The momentum', ar: 'الحركة المستمرة' } },
  { id: 'capital', kind: 'case', beat: { en: 'The numbers', ar: 'الأرقام' } },
  { id: 'conversions', kind: 'contract', beat: { en: 'The deal', ar: 'الصفقة' } },
] as const satisfies readonly { id: string; kind: Kind; beat: { en: string; ar: string } }[];

/** size: how close the camera is. shadow: how dark the lamp's shadow is. blur: how soft what is out of focus is. pace: how fast the camera travels. follow: how much it follows the mouse. */
export const LOOK = { size: 0.7, shadow: 0.4, blur: 0.5, pace: 0.9, follow: 2.5 };
