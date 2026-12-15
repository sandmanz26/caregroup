import PresensiScreen from '@/features/presensi/PresensiScreen';

/** Stack route (any signed-in role): the navigator draws the header, so the screen draws no title. */
export default function PresensiPelayananRoute() {
  return <PresensiScreen inStack />;
}
