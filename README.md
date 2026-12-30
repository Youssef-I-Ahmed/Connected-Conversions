# Connected Conversions

Website of Connected Conversions, built from the Figma file in `design/connected-conversions.fig`. Next.js App Router + TypeScript.

```
npm install
npm run dev     # http://localhost:3000, Arabic at /ar
npm run build
npm run art     # only after replacing the .fig: rebuilds lib/art.ts, app/cursor.css and the handshake drawing
```

| What | Where |
| --- | --- |
| Text, English and Arabic | `i18n/en.ts`, `i18n/ar.ts` |
| Phone, email, address, companies and their links | `lib/site.ts` |
| Social links | `SOCIAL` in `components/Footer.tsx` |
| Effect switches | `lib/motion-config.ts` |
| Home hero (3D emblem, scroll) | `components/Hero.tsx`, `lib/hero/`, `app/hero.css`, `public/assets/hero-building-tall.webp` for upright screens |
| Services, on Home and their own page (3D road, scroll) | `components/Journey.tsx`, `lib/journey/`, `app/journey.css` |
| About (3D city whose streets are the logo, scroll) | `components/AboutCity.tsx`, `lib/about/`, `app/city.css` |
| Why us (3D ride along the logo, scroll) | `components/WhyRide.tsx`, `lib/why/`, `app/why.css`, `public/assets/why-road.json` |
| Careers (3D crowd that becomes the logo, scroll) | `components/CareersPlace.tsx`, `lib/careers/`, `app/place.css` |
| Subsidiaries (3D film: the way to a deal, scroll). Which thing stands for which company: `lib/subsidiaries/film/story.ts` | `components/SubsidiariesFilm.tsx`, `lib/subsidiaries/film/`, `app/film.css` on top of `app/ring.css`, `public/assets/film/hand.json`, `public/assets/company-marks.json` |
| Subsidiaries before that (3D arms that become one ring), with `subsidiariesFilm: false` | `components/SubsidiariesRing.tsx`, `lib/subsidiaries/`, `app/ring.css` |
| Connect (the logo becomes a handshake as the form is filled in) | `components/ConnectShake.tsx`, `lib/connect/`, `app/pages.css`, `public/assets/logo-to-handshake.json` |
| Preloader, and the way from page to page (four fingers of the logo's hand) | `components/Fingers.tsx`, `lib/fingers.ts`, `app/fingers.css` |
| UPPERCASE for every word and short phrase, but not for the items of a list | `app/caps.css` |
| Page styles (desktop, then phones and tablets) | `app/pages.css` |
| Header and footer, sized by the group's shared standard | `app/header.css`, `app/footer.css` |

The contact form sends through Resend. The variables it needs are in `.env.example`, the rules of its fields in `lib/contact.ts`.
