# Features

One folder per area. Route files in `src/app/` only re-export a screen from here.

Rules for every screen (production bar):
- UI only from `@/ui` (Screen, Card, Section, ListRow/List, Button, IconButton, Text, Badge, Avatar, IconTile, Sheet, TextField, SelectField, ChipTabs, Segmented, RadioCard, ProgressBar, Stepper, EmptyState, Notice, PressableScale) and tokens (`colors`, `palette`, `tones`, `space`, `radius`). No raw hex colours, no inline magic font sizes — use `Text variant`.
- Data/actions only from `useApp()` (`@/store`) and pure logic from `@/domain/logic`. No business rules inside components.
- Copy in Bahasa Indonesia, identical to the web hi-fi (`/hifi/src`). Behaviour identical to the hi-fi unless noted.
- Accessibility: every pressable has `accessibilityLabel`; headers use `accessibilityRole="header"`; targets ≥ 44pt.
- Navigation with `expo-router` (`router.push('/jadwal')`, `<Link>`). Tab routes: `/`, `/komsel`, `/temu-firman`, `/presensi` (members), `/admin` (others), `/profil`. Stack routes: `/pengaturan`, `/tentang`, `/jadwal`, `/doa`, `/presensi-pelayanan`.
- Lists: `.map` inside a Card for short lists; `FlatList`/`SectionList` (stable `keyExtractor`) when the list can grow unbounded. Never nest a virtualized list in a ScrollView: stack screens render it as the screen itself (`Doa`, super-admin `Peserta`) and sheets use `<Sheet scroll={false}>` (komsel `Anggota`).
- Role-restricted routes are wrapped in `RequireRole` (`features/shared`), rules in `ROUTE_ROLES` (`domain/logic/access.ts`). UX guard only; server RBAC is mandatory.
- Anything shown once and secret (temporary passwords) uses `OneTimeSecret` from `@/ui`, never `Notice` text.
- Shared feature code lives in `features/shared/` (e.g. `attendance/` with a `canEdit` prop used by Care Group and the leader panel). One component per file; `home/cards/` has one file per card.
- Selects are typed: `SelectField<T>` with `Option<T>[]`, no `as` casts at call sites. Navigation targets use the `AppHref` type.
- Forms: trim on submit; phone fields use `phoneError` + `keyboardType="phone-pad"`; birth dates use `validateBirthDate` from `@/domain/validation`. `TextField` has a default `maxLength` (200, 1000 multiline).
- Journey images: `require('../../../assets/journey/<id>.png')` via `expo-image`.
