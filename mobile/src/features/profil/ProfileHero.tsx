import { useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Phone, Settings } from 'lucide-react-native';
import { Avatar, IconButton, PressableScale, Text, heroGradient, palette, radius, shadow, space } from '@/ui';

type ProfileHeroProps = {
  name: string;
  initials: string;
  roleLabel: string;
  phone: string;
  showFullInfo: boolean;
  onToggleFullInfo: () => void;
  onOpenSettings: () => void;
};

export function ProfileHero({ name, initials, roleLabel, phone, showFullInfo, onToggleFullInfo, onOpenSettings }: ProfileHeroProps) {
  const [photoNote, setPhotoNote] = useState(false);
  return (
    <LinearGradient
      colors={heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radius.xl, padding: space.lg, gap: space.md }, shadow.raised]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm }}>
        <IconButton
          icon={showFullInfo ? EyeOff : Eye}
          tone="glass"
          label={showFullInfo ? 'Sembunyikan informasi lengkap' : 'Lihat informasi lengkap'}
          onPress={onToggleFullInfo}
        />
        <IconButton icon={Settings} tone="glass" label="Pengaturan" onPress={onOpenSettings} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <PressableScale
          onPress={() => setPhotoNote((v) => !v)}
          accessibilityLabel="Foto profil"
          accessibilityHint="Segera hadir"
          hitSlop={4}
        >
          <Avatar initials={initials} size="lg" />
        </PressableScale>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title2" color={palette.white} numberOfLines={2} accessibilityRole="header">{name}</Text>
          <Text variant="callout" color={palette.blue100}>{roleLabel}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <Phone size={12} color={palette.blue100} />
            <Text variant="footnote" color={palette.blue100}>{phone}</Text>
          </View>
        </View>
      </View>
      {photoNote ? <Text variant="footnote" color={palette.blue100} accessibilityLiveRegion="polite">Foto profil segera hadir</Text> : null}
    </LinearGradient>
  );
}
