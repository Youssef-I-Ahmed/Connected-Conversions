// Every effect has a switch here. Turn one off and the page falls back to the plain Figma layout.
export const motion = {
  preloader: true, // the site opens with four fingers of the logo's hand, one for each part that has loaded (lib/fingers)
  pageFingers: true, // from page to page the four fingers cross the screen with the name of the next page
  heroScroll: true, // Home: the 3D emblem that shakes hands and becomes the building, one scroll at a time (lib/hero)
  servicesJourney: true, // Home and Services: the six services as stops on the logo's road (lib/journey). false: the six cards
  aboutCity: true, // About: a city whose streets turn out to be the logo (lib/about). false: the text and the two cards
  whyRide: true, // Why us: a ride along the logo laid down as a road, one reason at each arch (lib/why). false: the white cards
  careersPlace: true, // Careers: a crowd that becomes the logo, with one place left for you (lib/careers). false: the text
  subsidiariesFilm: true, // Subsidiaries: the way to a deal as a quiet film in one office, every thing in it a company (lib/subsidiaries/film). false: the ring under this line
  subsidiariesRing: true, // Subsidiaries: eight arms, one for each company, that take hold of each other (lib/subsidiaries). false: the logos on white cards
  ringClicks: true, // there, a company also comes with a click on its dot or its arm, or a swipe to the side. false: with the scroll only. For the mouse; for fingers see touchClicks
  connectShake: true, // Connect: the logo becomes a handshake as the form is filled in (lib/connect). false: the handshake as a still picture
  appear: true, // the service cards on Home rise in and a hand takes each one
  cardHover: true, // Figma: cards and buttons scale under the mouse
  navFold: true, // desktop: header folds into one round button past the top (false: it hides and comes back)
  foldMark: 'lines' as 'lines' | 'bars' | 'hand', // what that button shows: 'lines' = a menu icon of the hand, its fingers tapping for as long as it is open (as the waves run on Connected Flow), 'bars' = a menu icon of four stripes drawn from the hand, 'hand' = the hand of the emblem itself
  menuIcon: true, // the phone's menu button shows the same moving icon as the desktop's (it plays by itself: touchEvery) and turns into the X when open. false = three plain lines
  smallMenu: true, // the phone menu is a small card that drops out under the round button, with the language beside the button and the page still in view, as on Connected Flow and Connected Identity. false = the menu over the whole screen
  menuRail: true, // a moving drawing beside the links of the small phone menu: the logo's hand holds the arm at the current page, its fingers opening and closing every touchEvery seconds (lib/menu-rail.ts). false = links only
  navStays: ['about', 'subsidiaries', 'why-us', 'careers', 'connect'] as string[], // desktop: on these pages the header stays whole all the way down
  navHide: false, // phones: true = the whole header leaves on the way down and returns on the way up. false = only the logo leaves, the menu button stays, on every page
  footerReveal: true, // the page lifts off the footer
  footerWaits: 0.7, // the footer comes only after the page's last scene has ended and stood for so many seconds; a scroll before that does nothing. 0 = at once
  footerWord: true, // the big footer word: the letter under the mouse is dressed as the logo; on phones by itself (touchEvery)
  nameColors: true, // company names in the footer take their own colour
  handCursor: true, // the hand from the emblem as the mouse pointer
  touchEvery: 3, // touch screens have no hover: what the mouse would start plays by itself, again every so many seconds
  touchClicks: false, // Subsidiaries on touch screens: true = the dots and a swipe to the side also go to a company. false = the scroll only
  scrollPace: 1.35, // how fast a scene plays after a scroll, on every page: 1 = as it was, 2 = twice as fast
  iphoneLight: true, // iPhones only: the 3D is drawn with 2 points for each of the screen's own instead of 2.5, with lighter shadows and softness (lib/iphone). false = as on every other phone
  topOnReload: true, // a refresh always starts at the top of the page
  langSwitch: true, // العربية / EN button
} as const;
