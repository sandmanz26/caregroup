import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { palette } from '@/ui';

/** Round tinted icon used at the start of home cards. */
export function IconDisc({ icon: Icon, tone }: { icon: LucideIcon; tone: 'blue' | 'green' | 'ink' }) {
  const fg = tone === 'blue' ? palette.blue700 : tone === 'green' ? palette.green600 : palette.ink600;
  const bg = tone === 'blue' ? palette.blue100 : tone === 'green' ? palette.green100 : palette.ink200;
  return (
    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={19} color={fg} />
    </View>
  );
}
